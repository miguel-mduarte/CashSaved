import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

const ana = "00000000-0000-4000-8000-000000000001";
const bia = "00000000-0000-4000-8000-000000000002";
const read = (path) => readFileSync("database/" + path, "utf8");
const baseline = "20260621_full_schema_reconcile.sql";

// Sem cliente HTTP ou URL externa. PostgreSQL real, contratos mínimos do Supabase.
async function database(t) {
  const db = new PGlite({ extensions: { pgcrypto } });
  t.after(() => db.close());
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create schema storage;
    create table storage.buckets(id text primary key, name text, public boolean);
    create table storage.objects(bucket_id text, name text);
    alter table storage.objects enable row level security;
    create function storage.foldername(text) returns text[] language sql as
      $$ select (string_to_array($1, '/'))[1:array_length(string_to_array($1,'/'),1)-1] $$;
    grant usage on schema auth, storage to authenticated, anon;
    grant select,insert,update,delete on storage.objects to authenticated;
    insert into auth.users values ('${ana}'), ('${bia}');
  `);
  return db;
}

async function login(db, id) {
  await db.exec("reset role; set role authenticated");
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
}
const denied = { code: "42501" };
const insert =
  "insert into transactions(user_id,title,amount,type,transaction_date,external_id) values ($1,'teste',10.25,'expense','2028-02-29','001')";

async function contracts(db) {
  await db.exec("set role anon");
  await assert.rejects(db.query("select id from profiles"), denied);
  await login(db, ana);
  await db.query("insert into profiles(id) values ($1)", [ana]);
  await assert.rejects(
    db.query("insert into profiles(id) values ($1)", [bia]),
    denied,
  );
  await db.query(insert, [ana]);
  await assert.rejects(db.query(insert, [ana]), { code: "23505" });
  await db.query("insert into storage.objects values ('avatars',$1)", [
    ana + "/foto",
  ]);
  const {
    rows: [{ id: plan }],
  } = await db.query(
    "insert into planned_expenses(user_id,title,amount,expected_date) values($1,'Plano',10,'2028-02-29') returning id",
    [ana],
  );
  const override =
    "insert into planned_expense_overrides(user_id,planned_expense_id,month) values($1,$2,'2028-02-01')";
  await db.query(
    "insert into accounts(user_id,name,type) values ($1,'Conta','cash')",
    [ana],
  );
  await db.query(
    "insert into credit_cards(user_id,name,account_id) select $1,'Cartão',id from accounts",
    [ana],
  );
  await db.query("insert into categories(user_id,name) values ($1,'Teste')", [
    ana,
  ]);
  await db.query(
    "insert into portfolios(user_id,name) values ($1,'Carteira')",
    [ana],
  );
  const privateTables = [
    "accounts",
    "credit_cards",
    "categories",
    "portfolios",
  ];
  for (const table of privateTables) {
    assert.equal(
      (await db.query(`update ${table} set name='Próprio'`)).affectedRows,
      1,
      table,
    );
  }
  await login(db, bia);
  await db.query("insert into profiles(id) values ($1)", [bia]);
  for (const table of privateTables) {
    assert.deepEqual(
      (await db.query(`select id from ${table}`)).rows,
      [],
      table,
    );
    assert.equal(
      (await db.query(`update ${table} set name='Outro'`)).affectedRows,
      0,
      table,
    );
    assert.equal(
      (await db.query(`delete from ${table}`)).affectedRows,
      0,
      table,
    );
  }
  assert.deepEqual((await db.query("select id from profiles")).rows, [
    { id: bia },
  ]);
  assert.deepEqual((await db.query("select * from transactions")).rows, []);
  assert.equal(
    (await db.query("update transactions set amount=1")).affectedRows,
    0,
  );
  assert.equal((await db.query("delete from transactions")).affectedRows, 0);
  await assert.rejects(db.query(insert, [ana]), denied);
  await assert.rejects(
    db.query("insert into storage.objects values ('avatars',$1)", [
      ana + "/outra",
    ]),
    denied,
  );
  await assert.rejects(db.query(override, [bia, plan]), denied);
  await db.query(insert, [bia]);
  await assert.rejects(
    db.query("update transactions set user_id=$1", [ana]),
    denied,
  );
  assert.equal((await db.query("delete from transactions")).affectedRows, 1);
  await login(db, ana);
  for (const table of privateTables) {
    assert.deepEqual(
      (await db.query(`select name from ${table}`)).rows,
      [{ name: "Próprio" }],
      table,
    );
  }
  await db.query(override, [ana, plan]);
  assert.deepEqual(
    (await db.query("select amount::text from transactions")).rows,
    [{ amount: "10.25" }],
  );
}

test("schema novo isola dois titulares, avatares e identificadores de extrato", async (t) => {
  const db = await database(t);
  await db.exec(read("schema.sql"));
  await contracts(db);
  await ownership(db);
  await atomicImport(db);
});

async function upgrade(db) {
  const reconcile = read("migrations/" + baseline);
  await db.exec(reconcile);
  await db.exec(
    "insert into auth.users values ('ffffffff-ffff-4fff-8fff-ffffffffffff'); insert into profiles(id,full_name) select id,'legado' from auth.users order by id desc limit 1",
  );
  await db.exec(reconcile);
  for (const name of readdirSync("database/migrations").sort()) {
    if (name > baseline && name.endsWith(".sql"))
      await db.exec(read("migrations/" + name));
  }
}
test("reconciliação repetida preserva registros e políticas após os incrementos", async (t) => {
  const db = await database(t);
  await upgrade(db);
  assert.equal(
    (await db.query("select full_name from profiles")).rows[0].full_name,
    "legado",
  );
  await contracts(db);
  await ownership(db);
  await atomicImport(db);
});

async function catalog(db) {
  const queries = {
    columns: `select table_name,column_name,udt_name,is_nullable,numeric_precision,numeric_scale
 from information_schema.columns where table_schema='public' order by 1,2`,
    rls: `select tablename,rowsecurity from pg_tables where schemaname='public' order by 1`,
    // PostgreSQL usa USING quando WITH CHECK é omitido em UPDATE ou ALL.
    policies: `select schemaname,tablename,cmd,permissive,roles::text,qual,
 case when cmd in ('UPDATE','ALL') then coalesce(with_check,qual) else with_check end as effective_check
 from pg_policies
 where schemaname in ('public','storage') order by 1,2,3,4,5,6,7`,
    grants: `select table_name,grantee,privilege_type from information_schema.table_privileges
 where table_schema='public' and grantee in ('anon','authenticated','PUBLIC') order by 1,2,3`,
    references: `select conrelid::regclass::text as child,pg_get_constraintdef(oid) as definition from pg_constraint
 where connamespace='public'::regnamespace and contype='f' order by 1,2`,
  };
  const result = {};
  for (const [key, sql] of Object.entries(queries))
    result[key] = (await db.query(sql)).rows;
  return result;
}
test("instalação e atualização têm colunas, referências e autorização equivalentes", async (t) => {
  const fresh = await database(t);
  await fresh.exec(read("schema.sql"));
  const upgraded = await database(t);
  await upgrade(upgraded);
  const expected = await catalog(fresh);
  const actual = await catalog(upgraded);
  for (const key of Object.keys(expected))
    assert.deepEqual(actual[key], expected[key]);
});
async function ownership(db) {
  const idOf = async (sql, args = []) =>
    (await db.query(sql + " returning id", args)).rows[0].id;
  const foreign = {};
  for (const table of ["accounts", "categories", "credit_cards", "portfolios"])
    foreign[table] = (await db.query(`select id from ${table}`)).rows[0].id;
  await login(db, bia);
  const account = await idOf(
    "insert into accounts(user_id,name,type) values($1,'Teste','cash')",
    [bia],
  );
  const portfolio = await idOf(
    "insert into portfolios(user_id,name) values($1,'Teste')",
    [bia],
  );
  const asset = await idOf(
    "insert into assets(symbol,name,type) values('TEST','Teste','stock')",
  );
  const card = await idOf(
    "insert into credit_cards(user_id,name,account_id) values($1,'Teste',$2)",
    [bia, account],
  );
  const transaction = await idOf(insert, [bia]);
  const operation = await idOf(
    "insert into investment_transactions(user_id,portfolio_id,asset_id,type,quantity,price,transaction_date) values($1,$2,$3,'buy',1,1,'2025-01-01')",
    [bia, portfolio, asset],
  );
  const pairs = [
    [
      "credit_cards",
      card,
      "account_id",
      foreign.accounts,
      "user_id,name",
      "$1,'Teste'",
    ],
    [
      "investment_transactions",
      operation,
      "portfolio_id",
      foreign.portfolios,
      "user_id,asset_id,type,quantity,price,transaction_date",
      `$1,'${asset}','buy',1,1,'2025-01-01'`,
    ],
    ...[
      ["account_id", "accounts"],
      ["credit_card_id", "credit_cards"],
      ["category_id", "categories"],
    ].map(([field, parent]) => [
      "transactions",
      transaction,
      field,
      foreign[parent],
      "user_id,title,amount,type,transaction_date",
      "$1,'Teste',1,'expense',current_date",
    ]),
  ];
  for (const [table, id, column, other, fields, values] of pairs) {
    const fk = { code: "23503" };
    await assert.rejects(
      db.query(
        `insert into ${table}(${fields},${column}) values(${values},$2)`,
        [bia, other],
      ),
      fk,
      column,
    );
    await assert.rejects(
      db.query(`update ${table} set ${column}=$1 where id=$2`, [other, id]),
      fk,
      column,
    );
  }
  await db.query("update transactions set credit_card_id=$1 where id=$2", [
    card,
    transaction,
  ]);
  await db.query("delete from accounts where id=$1", [account]);
  assert.deepEqual(
    (await db.query("select id,user_id,credit_card_id from transactions")).rows,
    [{ id: transaction, user_id: bia, credit_card_id: null }],
  );
  assert.equal((await db.query("select id from credit_cards")).rows.length, 0);
  await login(db, ana);
  assert.equal(
    (await db.query("select id from credit_cards")).rows[0].id,
    foreign.credit_cards,
  );
}

test("vínculo legado indevido bloqueia migração sem apagar registros", async (t) => {
  const db = await database(t);
  await db.exec(read("migrations/" + baseline));
  await db.exec(`insert into profiles(id) select id from auth.users;
insert into accounts(user_id,name,type) values('${ana}','Conta','cash');
insert into credit_cards(user_id,name,account_id) select '${bia}','Cartão',id from accounts;`);
  await assert.rejects(db.exec(read("migrations/20261223_01_ownership.sql")), {
    code: "23503",
  });
  await db.exec("rollback");
  assert.deepEqual((await db.query("select user_id from credit_cards")).rows, [
    { user_id: bia },
  ]);
  assert.equal(
    (
      await db.query(
        "select cardinality(conkey) as keys from pg_constraint where conname='credit_cards_account_id_fkey'",
      )
    ).rows[0].keys,
    1,
  );
});
async function atomicImport(db) {
  const rpc = async (rows) =>
    (
      await db.query("select public.import_transactions($1::jsonb) as saved", [
        JSON.stringify(rows),
      ])
    ).rows[0].saved;
  const account_id = (await db.query("select id from accounts limit 1")).rows[0]
    .id;
  await db.query(
    "update transactions set account_id=$1 where external_id='001'",
    [account_id],
  );
  const item = {
    account_id,
    title: "Loja",
    type: "expense",
    amount: 10.25,
    transaction_date: "2028-02-29",
  };
  const original = (
    await db.query(
      "select id,updated_at::text as version from transactions where external_id='001'",
    )
  ).rows[0];
  const replace = {
    ...item,
    replace_id: original.id,
    replace_version: original.version,
  };
  await login(db, bia);
  await assert.rejects(rpc([replace]), { code: "P0001" });
  await login(db, ana);
  await assert.rejects(rpc([{ ...replace, replace_version: "2000-01-01" }]), {
    code: "P0001",
  });
  for (const amount of [0, -1, 0.001, 1.005, 10000000000]) {
    await assert.rejects(rpc([replace, { ...item, amount }]), {
      code: "22003",
    });
    await assert.rejects(
      db.query(
        "insert into transactions(user_id,title,amount,type,transaction_date) values ($1,'D3',$2,'expense','2028-01-01')",
        [ana, amount],
      ),
      { code: "23514" },
    );
  }
  // Falha depois da remoção deve desfazer o lote inteiro.
  await assert.rejects(rpc([replace, { ...item, title: null }]), {
    code: "23502",
  });
  await assert.rejects(rpc([replace, { ...item, category_id: bia }]), {
    code: "23503",
  });
  assert.deepEqual(
    (await db.query("select id,amount::text from transactions")).rows,
    [{ id: original.id, amount: "10.25" }],
  );
  await assert.rejects(rpc([replace, replace]), { code: "P0001" });
  assert.equal(await rpc([replace]), 1);
  await assert.rejects(rpc([replace]), { code: "P0001" });
  assert.equal(await rpc([item]), 0);
  const payment = { ...item, external_id: "002" };
  assert.equal(await rpc([payment]), 1);
  assert.equal(await rpc([payment]), 0);
  assert.deepEqual(
    (
      await db.query(
        "select count(*)::int as n,sum(amount)::text as total from transactions",
      )
    ).rows,
    [{ n: 2, total: "20.50" }],
  );
  await db.exec("reset role; set role anon");
  await assert.rejects(rpc([item]), denied);
}

test("D3 • migração conserva transação legada e bloqueia nova fração de centavo", async (t) => {
  const db = await database(t);
  await db.exec(read("migrations/" + baseline));
  await db.exec("insert into profiles(id) select id from auth.users");
  await db.query(insert.replace("10.25", "0"), [ana]);
  await db.exec(read("migrations/20261223_01_ownership.sql"));
  await db.exec(read("migrations/20261223_02_atomic_import.sql"));
  await db.exec(read("migrations/20261223_03_money.sql"));
  assert.deepEqual(
    (await db.query("select amount::text from transactions")).rows,
    [{ amount: "0.00" }],
  );
  await db.exec("update transactions set amount=9999999999.99");
  await assert.rejects(
    db.exec("update transactions set amount=9999999999.9900001"),
    { code: "23514" },
  );
  await db.exec(
    "alter table transactions validate constraint transactions_amount_money",
  );
});

test("D4 • categoria, origem e mês do ajuste no banco", async (t) => {
  const db = await database(t);
  await db.exec(read("schema.sql"));
  await db.exec("insert into profiles(id) select id from auth.users");
  await login(db, ana);
  const id = async (sql) => (await db.query(sql + " returning id")).rows[0].id;
  const category = await id(
    "insert into categories(user_id,name,type) values(auth.uid(),'D4','expense')",
  );
  const account = await id(
    "insert into accounts(user_id,name,type) values(auth.uid(),'A','cash')",
  );
  const card = await id(
    "insert into credit_cards(user_id,name,account_id) select auth.uid(),'C',id from accounts",
  );
  const row = {
    title: "A",
    type: "expense",
    amount: 10,
    transaction_date: "2028-02-29",
  };
  const rpc = (rows) =>
    db.query("select public.import_transactions($1::jsonb) as n", [
      JSON.stringify(rows),
    ]);
  const item = { ...row, account_id: account };
  for (const batch of [
    [row],
    [{ ...item, credit_card_id: card }],
    [item, { ...row, credit_card_id: card }],
    [{ ...item, transaction_date: "2027-02-29" }],
    [{ ...item, transaction_date: "tomorrow" }],
  ])
    await assert.rejects(rpc(batch), { code: "22023" });
  assert.equal((await rpc([{ ...item, category_id: category }])).rows[0].n, 1);
  await assert.rejects(
    rpc([{ ...item, category_id: category, type: "income" }]),
    { code: "23503" },
  );
  await assert.rejects(rpc([{ ...item, category_id: bia }]), { code: "23503" });
  await assert.rejects(db.exec("update categories set type='income'"), {
    code: "23503",
  });
  await assert.rejects(db.exec("update transactions set type='income'"), {
    code: "23503",
  });
  await db.exec(
    "update categories set name='Novo',color='#000000'; delete from categories;delete from accounts",
  );
  assert.deepEqual(
    (await db.query("select account_id,category_id,type from transactions"))
      .rows,
    [{ account_id: null, category_id: null, type: "expense" }],
  );
  await db.query(insert, [ana]);
  const other = await id(
    "insert into accounts(user_id,name,type) values(auth.uid(),'B','cash')",
  );
  const otherCard = await id(
    "insert into credit_cards(user_id,name,account_id) select auth.uid(),'D',id from accounts",
  );
  assert.equal(
    (await rpc([{ ...row, credit_card_id: otherCard }])).rows[0].n,
    1,
  );
  assert.ok(other);
  const plan = await id(
    "insert into planned_expenses(user_id,title,amount,expected_date,recurrence) values(auth.uid(),'Plano',10,'2028-01-31','monthly')",
  );
  const adjust =
    "insert into planned_expense_overrides(user_id,planned_expense_id,month,expected_date) values(auth.uid(),$1,'2028-02-01',$2)";
  await assert.rejects(db.query(adjust, [plan, "2028-03-01"]), {
    code: "23514",
  });
  await db.query(adjust, [plan, "2028-02-29"]);
});

test("D5 • identifica por destino e protege confirmação e revisão", async (t) => {
  const db = await database(t);
  await db.exec(read("schema.sql"));
  await login(db, ana);
  await db.exec(
    "insert into profiles(id) values(auth.uid()); insert into accounts(user_id,name,type) values(auth.uid(),'A','cash'),(auth.uid(),'B','cash')",
  );
  const [a, b] = (await db.query("select id from accounts order by name")).rows;
  const one = async (sql, args = []) => (await db.query(sql, args)).rows[0].n;
  const old = (rows) =>
    one("select import_transactions($1::jsonb) n", [JSON.stringify(rows)]);
  const x = {
    transaction_date: "2026-01-10",
    type: "expense",
    amount: 10,
    title: "Loja",
    external_id: "X",
    account_id: a.id,
  };
  assert.equal(await old([x]), 1);
  assert.equal(await old([{ ...x, account_id: b.id, amount: 27 }]), 1);
  assert.equal(await one("select sum(amount)::text n from transactions"), "37");
  await assert.rejects(old([{ ...x, amount: 50 }]), { code: "22023" });
  const review = (rows) =>
    one("select review_import($1::jsonb) n", [JSON.stringify(rows)]);
  const save = (rows, id, rev) =>
    one("select confirm_import($1::jsonb,$2,$3) n", [
      JSON.stringify(rows),
      id,
      rev,
    ]);
  const coffee = { ...x, title: "Café", amount: 5, external_id: null };
  const pair = [coffee, coffee];
  const { revision } = await review(pair);
  assert.equal(await save(pair, ana, revision), 2);
  assert.equal(await save(pair, ana, revision), 2);
  await assert.rejects(save([coffee], ana, revision), { code: "22023" });
  await assert.rejects(save(pair, bia, revision), { code: "P0001" });
  const three = [...pair, coffee];
  const current = await review(three);
  assert.equal(current.matches.length, 2);
  const choices = [
    { ...coffee, decision: "skip" },
    { ...coffee, decision: "skip" },
    { ...coffee, decision: "add" },
  ];
  assert.equal(await save(choices, bia, current.revision), 1);
  assert.equal(await one("select sum(amount)::text n from transactions"), "52");
  assert.equal(await one("select count(*)::int n from import_receipts"), 2);
  const card = await one(
    "insert into credit_cards(user_id,name,account_id) values(auth.uid(),'C',$1) returning id n",
    [a.id],
  );
  const charge = { ...x, account_id: null, credit_card_id: card };
  assert.equal(await old([charge]), 1);
  await db.query(
    "update transactions set account_id=$1 where account_id=$2 and external_id='X'",
    [b.id, a.id],
  );
  assert.equal(await old([x]), 0);
  await db.query("delete from credit_cards where id=$1", [card]);
  assert.equal(
    await one("select count(*)::int n from transactions where external_id='X'"),
    3,
  );
  await assert.rejects(
    old([
      { ...x, external_id: "Y" },
      { ...x, external_id: "Y", amount: 50 },
    ]),
    { code: "22023" },
  );
  const mixed = [coffee, { ...coffee, title: null, amount: 15 }];
  const prior = await review(mixed);
  const candidate = prior.matches[0];
  const replacement = {
    ...coffee,
    decision: "replace",
    replace_id: candidate.id,
    replace_version: candidate.version,
  };
  await assert.rejects(save([replacement, mixed[1]], card, prior.revision), {
    code: "23502",
  });
  assert.equal(await one("select count(*)::int n from import_receipts"), 2);
  assert.equal((await review(mixed)).revision, prior.revision);
  await db.exec(
    "insert into transactions(user_id,title,type,amount,account_id,transaction_date) select auth.uid(),'Manual','expense',5,id,'2026-01-10' from accounts where name='A'",
  );
  await assert.rejects(save(choices, card, current.revision), {
    code: "P0001",
  });
  await assert.rejects(db.exec("delete from import_receipts"), denied);
  await login(db, bia);
  assert.equal(await one("select count(*)::int n from import_receipts"), 0);
  await db.exec("reset role; set role anon");
  await assert.rejects(review([x]), denied);
  await assert.rejects(save([x], ana, revision), denied);
});

test("D6 • protege a posição em escrita direta, edição e exclusão", async (t) => {
  const db = await database(t);
  await db.exec(read("schema.sql"));
  await login(db, ana);
  await db.exec(
    "insert into profiles(id) values(auth.uid());insert into portfolios(user_id,name) values(auth.uid(),'D6');insert into assets(symbol,name,type,market) values('D6','D6','stock','B3')",
  );
  const write = (type, qty, day, price = 1, currency = "BRL") =>
    db.query(
      "insert into investment_transactions(user_id,portfolio_id,asset_id,type,quantity,price,transaction_date,currency) select auth.uid(),p.id,a.id,$1,$2,$3,$4,$5 from portfolios p cross join assets a",
      [type, qty, price, day, currency],
    );
  await write("buy", 10, "2025-01-02");
  await assert.rejects(write("sell", 6, "2025-01-01"), { code: "P6001" });
  await write("sell", 7, "2025-01-05");
  await assert.rejects(write("sell", 4, "2025-01-03"), { code: "P6001" });
  await assert.rejects(
    db.exec("delete from investment_transactions where type='buy'"),
    { code: "P6001" },
  );
  await assert.rejects(
    db.exec("update investment_transactions set quantity=4 where type='buy'"),
    { code: "P6001" },
  );
  await assert.rejects(write("buy", "0.000000004", "2025-01-03"), {
    code: "23514",
  });
  await assert.rejects(write("buy", 1, "2025-01-03", "1.123456789"), {
    code: "23514",
  });
  await assert.rejects(write("buy", 1, "2025-01-03", 1, "USD"), {
    code: "23514",
  });
  await write("sell", 3, "2025-01-05");
  assert.equal(
    (await db.query("select count(*)::int n from investment_transactions"))
      .rows[0].n,
    3,
  );
});

test("D6 • migração recusa venda descoberta e preserva ordem e escala do legado", async (t) => {
  const db = await database(t);
  const migration = "20261224_06_investment_positions.sql";
  await db.exec(read("migrations/" + baseline));
  for (const name of readdirSync("database/migrations").sort()) {
    if (name > baseline && name < migration && name.endsWith(".sql"))
      await db.exec(read("migrations/" + name));
  }
  await db.exec(`insert into profiles(id) values('${ana}');
 insert into portfolios(user_id,name) values('${ana}','P');
 insert into assets(symbol,name,type,market) values('ATIVO','Teste','stock','B3');
 insert into investment_transactions(user_id,portfolio_id,asset_id,type,quantity,price,transaction_date)
 select p.user_id,p.id,a.id,'sell',1,2,'2025-02-02' from portfolios p cross join assets a where a.symbol='ATIVO';`);
  const up = read("migrations/" + migration);
  await assert.rejects(db.exec(up), { code: "P0001" });
  await db.exec("rollback");
  const count = async () =>
    (await db.query("select count(*)::int n from investment_transactions"))
      .rows[0].n;
  assert.equal(await count(), 1);
  await db.exec(
    "insert into investment_transactions(user_id,portfolio_id,asset_id,type,quantity,price,transaction_date) select p.user_id,p.id,a.id,'buy',1.00000001,1,'2025-02-01' from portfolios p cross join assets a where a.symbol='ATIVO'",
  );
  await db.exec(up);
  await login(db, ana);
  const snapshot = async () =>
    (await db.query("select investment_snapshot()->'transactions' as rows"))
      .rows[0].rows;
  const items = await snapshot();
  assert.equal(items[1].quantity, "1.00000001");
  assert.equal(items[1].position_order, null);
  await assert.rejects(
    db.exec("delete from investment_transactions where type='buy'"),
    { code: "P6001" },
  );
  assert.deepEqual(await snapshot(), items);
  await db.exec("reset role;set role anon");
  await assert.rejects(snapshot(), denied);
});

test("D6 • RPC desfaz ativo órfão, valida reenvio e inclui mais de mil operações", async (t) => {
  const db = await database(t);
  await db.exec(read("schema.sql"));
  await login(db, ana);
  await db.exec(
    "insert into profiles(id) values(auth.uid()); insert into portfolios(user_id,name) values(auth.uid(),'P'),(auth.uid(),'Q')",
  );
  const submit = (type, price = 2) =>
    db.query(
      "select record_investment($1,id,'ATIVO','B3','Fictício','stock',$2,1,$3,0,'2025-01-01',null) from portfolios where name='P'",
      [ana, type, price],
    );
  await assert.rejects(submit("sell"), { code: "P6001" });
  assert.equal((await db.query("select id from assets")).rows.length, 0);
  await submit("buy");
  await submit("buy");
  await assert.rejects(submit("buy", 5), { code: "22023" });
  await assert.rejects(
    db.exec(
      "insert into investment_transactions(user_id,portfolio_id,asset_id,type,quantity,price,transaction_date) select auth.uid(),p.id,a.id,'sell',1,2,'2025-01-01' from portfolios p cross join assets a where p.name='Q'",
    ),
    { code: "P6001" },
  );
  await db.exec(
    "insert into investment_transactions(user_id,portfolio_id,asset_id,type,quantity,price,transaction_date) select auth.uid(),p.id,a.id,'dividend',0,2,'2025-01-01' from portfolios p cross join assets a cross join generate_series(1,1000) where p.name='P'",
  );
  const { rows } = await db.query(
    "select jsonb_array_length(investment_snapshot()->'transactions') n",
  );
  assert.equal(rows[0].n, 1001);
  await db.exec("reset role;set role anon");
  await assert.rejects(
    db.query(
      "select record_investment(null,null,null,null,null,null,null,null,null,null,null,null)",
    ),
    denied,
  );
});

test("D7 • leitura integral, privada e estável inclusive acima de mil linhas", async (t) => {
  const db = await database(t);
  await db.exec(read("schema.sql"));
  await db.exec("set role anon");
  await assert.rejects(db.query("select public.cash_snapshot()"), denied);
  await login(db, ana);
  await db.exec(
    "insert into profiles(id) values(auth.uid());insert into accounts(user_id,name,type) values(auth.uid(),'A','cash');insert into transactions(user_id,title,type,amount,transaction_date) select auth.uid(),'T','expense',1,'2028-02-29' from generate_series(1,5000)",
  );
  const get = async () =>
    (await db.query("select cash_snapshot() as s")).rows[0].s;
  const first = await get();
  assert.equal(first.transactions.length, 5000);
  assert.equal(first.accounts[0].opening_date, null);
  assert.deepEqual(
    (await get()).transactions.map((t) => t.id),
    first.transactions.map((t) => t.id),
  );
  await login(db, bia);
  assert.deepEqual((await get()).transactions, []);
  assert.deepEqual((await get()).accounts, []);
});
test("D7 • legado mantém saldo e balance_date sem inferir abertura", async (t) => {
  const db = await database(t);
  const migration = "20261224_07_cash.sql";
  await db.exec(read("migrations/" + baseline));
  for (const name of readdirSync("database/migrations").sort()) {
    if (name > baseline && name < migration && name.endsWith(".sql"))
      await db.exec(read("migrations/" + name));
  }
  await db.exec("alter table accounts add column balance_date date");
  await login(db, ana);
  await db.exec(
    "insert into profiles(id) values(auth.uid()); insert into accounts(user_id,name,type,initial_balance,balance_date) values(auth.uid(),'A','cash',-1.23,'2028-02-29')",
  );
  await db.exec("reset role");
  const sql = read("migrations/" + migration);
  await db.exec(sql.replace("commit;", "rollback;"));
  assert.equal(
    (await db.query("select to_regprocedure('public.cash_snapshot()') as rpc"))
      .rows[0].rpc,
    null,
  );
  await db.exec(sql);
  await login(db, ana);
  const a = (await db.query("select cash_snapshot()->'accounts'->0 as a"))
    .rows[0].a;
  assert.equal(a.initial_balance, -1.23);
  assert.equal(a.balance_date, "2028-02-29");
  assert.equal(a.opening_date, null);
});
