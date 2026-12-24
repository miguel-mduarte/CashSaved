import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

// Não aceita URL, chave ou sessão da aplicação.
const local = JSON.parse(
  execFileSync("supabase", ["status", "-o", "json"], {
    cwd: "tests/local",
    encoding: "utf8",
  }),
);
const url = "http://127.0.0.1:54321";
assert.equal(local.API_URL, url);
function client() {
  return createClient(url, local.PUBLISHABLE_KEY ?? local.ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: (input, init) => {
        assert.equal(
          new URL(input instanceof Request ? input.url : input).origin,
          url,
        );
        return fetch(input, { ...init, redirect: "error" });
      },
    },
  });
}
function ok({ data, error }) {
  if (error)
    throw new Error(
      "Falha no serviço local: " +
        (error.code ?? error.status ?? "desconhecida"),
    );
  return data;
}
async function signup() {
  const db = client();
  const { user, session } = ok(
    await db.auth.signUp({
      email: randomUUID() + "@example.com",
      password: randomUUID(),
    }),
  );
  assert.ok(session);
  ok(await db.from("profiles").insert({ id: user.id }));
  return { db, id: user.id };
}
const a = await signup(),
  b = await signup();
const { id: account_id } = ok(
  await a.db
    .from("accounts")
    .insert({ user_id: a.id, name: "Teste", type: "cash" })
    .select("id")
    .single(),
);
assert.deepEqual(ok(await b.db.from("accounts").select("id")), []);
assert.equal(
  (
    await b.db
      .from("credit_cards")
      .insert({ account_id, user_id: b.id, name: "Teste" })
  ).error?.code,
  "23503",
);
const file = a.id + "/teste.txt";
ok(await a.db.storage.from("avatars").upload(file, "teste"));
assert.ok(
  (await b.db.storage.from("avatars").upload(a.id + "/outro.txt", "teste"))
    .error,
);
ok(await a.db.storage.from("avatars").remove([file]));
const row = {
  title: "Teste",
  amount: 10.25,
  type: "expense",
  transaction_date: "2028-02-29",
  account_id,
};
const rpc = (db, p_rows) => db.rpc("import_transactions", { p_rows });
assert.ok((await rpc(client(), [row])).error);
const other = client();
const { session } = ok(await a.db.auth.getSession());
ok(
  await other.auth.setSession({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
  }),
);
const counts = await Promise.all(
  [a.db, other].map(async (db) => ok(await rpc(db, [row]))),
);
assert.deepEqual(counts.sort(), [0, 1]);
const read = async () =>
  ok(
    await a.db
      .from("transactions")
      .select("id,updated_at,title,amount")
      .single(),
  );
const before = await read();
const replacement = {
  ...row,
  title: "Novo",
  replace_id: before.id,
  replace_version: before.updated_at,
};
assert.equal(
  (
    await rpc(a.db, [
      replacement,
      { ...row, title: "Inválida", category_id: randomUUID() },
    ])
  ).error?.code,
  "23503",
);
assert.deepEqual(await read(), before);
const attempts = await Promise.all([
  rpc(a.db, [replacement]),
  rpc(other, [replacement]),
]);
assert.deepEqual(attempts.map((r) => r.error?.code ?? String(r.data)).sort(), [
  "1",
  "P0001",
]);
assert.equal((await read()).title, "Novo");
assert.deepEqual(ok(await b.db.from("transactions").select("id")), []);
console.log(
  "Supabase local: Auth, Storage, isolamento, rollback e reenvios concorrentes aprovados.",
);
const { investments } = await import("./investimentos.mjs");
await investments(a, other, b);
if (process.argv.includes("--browser")) {
  const { review } = await import("./revisao.mjs");
  await review(
    url,
    local.PUBLISHABLE_KEY ?? local.ANON_KEY,
    session,
    read,
    a.db,
  );
}
const incoming = [{ ...row, title: "D5", amount: 25 }];
const review = ok(await a.db.rpc("review_import", { p_rows: incoming }));
const request = randomUUID();
const confirm = (db, id) =>
  db.rpc("confirm_import", {
    p_rows: incoming,
    p_request: id,
    p_revision: review.revision,
  });
const both = await Promise.all([
  confirm(a.db, request),
  confirm(other, request),
]);
assert.deepEqual(both.map(ok), [1, 1]);
assert.equal((await confirm(other, randomUUID())).error?.code, "P0001");
assert.equal(
  ok(await a.db.from("transactions").select("id").eq("title", "D5")).length,
  1,
);
assert.deepEqual(ok(await b.db.from("import_receipts").select("saved")), []);
console.log("D5 • duas sessões, um recibo, uma gravação e revisão expirada.");
const many = Array.from({ length: 1001 }, (_, i) => ({
  user_id: a.id,
  account_id,
  title: "D7-" + i,
  amount: 1,
  type: "expense",
  transaction_date: "2028-02-29",
}));
ok(await a.db.from("transactions").insert(many));
assert.equal(
  ok(await a.db.rpc("cash_snapshot")).transactions.filter((t) =>
    t.title.startsWith("D7-"),
  ).length,
  1001,
);
assert.deepEqual(ok(await b.db.rpc("cash_snapshot")).transactions, []);
console.log("D7 • 1001 movimentos via PostgREST local e isolamento.");
