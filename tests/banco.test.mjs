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
  // Controle de D2. A ação atual ainda não usa uma transação única.
  await assert.rejects(
    db.transaction(async (tx) => {
      assert.equal(
        (await tx.query("delete from transactions where external_id='001'"))
          .affectedRows,
        1,
      );
      await tx.query(
        "insert into transactions(user_id,title,amount,type,transaction_date) values ($1,'Teste',10,'expense','2027-02-29')",
        [ana],
      );
    }),
    { code: "22008" },
  );
  assert.deepEqual(
    (await db.query("select amount::text from transactions")).rows,
    [{ amount: "10.25" }],
  );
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
