import { test } from "node:test";
import assert from "node:assert/strict";
import { inspectFile, inspectChange, checkSuite } from "../scripts/policy.mjs";

test("bloqueia extratos, chaves e saídas geradas sem imprimir credenciais", () => {
  for (const path of [
    "a/banco.ofx",
    "c/arquivo.CSV",
    "exemplos-extratos/a.txt",
    ".env.local",
    "chave.pem",
    "public/pdf.worker.min.mjs",
    ".next/static/index.js",
  ])
    assert.ok(inspectFile(path, "").length, path);
  const fake = "sb_secret_" + "a".repeat(24);
  const errors = inspectFile("config.ts", fake);
  assert.ok(errors.length && !errors.join("").includes(fake));
  assert.deepEqual(
    inspectFile(".env.example", "NEXT_PUBLIC_SUPABASE_URL="),
    [],
  );
});
test("migração publicada é preservada e schema consolidado pode evoluir", () => {
  for (const op of ["M", "D", "T"])
    assert.ok(inspectChange(op, "database/migrations/001.sql").length);
  assert.ok(inspectChange("A", "database/migrations/002.sql").length);
  assert.deepEqual(inspectChange("M", "database/schema.sql"), []);
});
test("reprova testes omitidos, pendentes, pulados ou abaixo do mínimo", () => {
  const ok = { passed: 2, failed: 0, skipped: 0, todo: 0 };
  assert.deepEqual(checkSuite(ok, 2), []);
  for (const delta of [
    { passed: 0 },
    { passed: 1 },
    { failed: 1 },
    { skipped: 1 },
    { todo: 1 },
  ])
    assert.ok(checkSuite({ ...ok, ...delta }, 2).length);
});

test("não aceita contagem ausente, cancelamento ou token de sessão em arquivo", () => {
  const stats = { passed: 1, failed: 0, skipped: 0, todo: 0 };
  assert.ok(checkSuite({ ...stats, cancelled: 1 }, 1).length);
  assert.ok(checkSuite({}, 1).length);
  const token = ["eyJ" + "a".repeat(24), "b".repeat(30), "c".repeat(30)].join(
    ".",
  );
  assert.ok(inspectFile("config.ts", token).length);
});

test("incremento SQL novo precisa vir depois da última migração da base", () => {
  const last = "database/migrations/20260621_full_schema_reconcile.sql";
  assert.ok(
    inspectChange("A", "database/migrations/20260620_anterior.sql", last)
      .length,
  );
  assert.deepEqual(
    inspectChange("A", "database/migrations/20260622_nova.sql", last),
    [],
  );
});

test("migrações precisam de data civil válida e extensão executada pelo ensaio", () => {
  for (const name of [
    "20270229_data.sql",
    "20281301_mes.sql",
    "20280601_teste.SQL",
    "sub/20280601_teste.sql",
    "20280601_teste.sql.txt",
  ]) {
    assert.ok(inspectChange("A", "database/migrations/" + name).length, name);
  }
  assert.deepEqual(
    inspectChange("A", "database/migrations/20280229_ok.sql"),
    [],
  );
});
