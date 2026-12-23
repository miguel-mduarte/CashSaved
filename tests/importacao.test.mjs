import { test } from "node:test";
import assert from "node:assert/strict";
import { parseStatement } from "@/lib/imports/detect-bank";

const header = "Data,Valor,Identificador,Descrição";
test("dois pagamentos de mesmo valor mantêm seus identificadores na revisão", () => {
  const result = parseStatement(
    "sintetico.csv",
    header + '\n29/02/2028,-1.25,001,"Loja, A"\n29/02/2028,-1.25,002,"Loja, A"',
  );
  assert.equal(result.ok, true);
  assert.equal(result.bank, "nubank");
  assert.deepEqual(
    result.transactions,
    ["001", "002"].map((externalId) => ({
      externalId,
      description: "Loja, A",
      amount: 1.25,
      type: "expense",
      date: "2028-02-29",
    })),
  );
});
test("formato desconhecido ou lote sem movimento válido não inicia revisão", () => {
  for (const input of ["desconhecido", header + "\n29/02/2028,0,003,Saldo"])
    assert.equal(parseStatement("sintetico.csv", input).ok, false);
});
