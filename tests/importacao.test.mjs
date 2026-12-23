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

test("OFX mantém FITID, sinal e data bancária na virada do ano", () => {
  const result = parseStatement(
    "sintetico.ofx",
    [
      "<OFX><STMTTRN><DTPOSTED>20271231235959[-3:BRT]<TRNAMT>-0.01<FITID>0008<NAME>A &amp; B</STMTTRN>",
      "<STMTTRN><DTPOSTED>20280101<TRNAMT>0.01<FITID>0009<MEMO>Estorno</STMTTRN></OFX>",
    ].join("\n"),
  );
  assert.equal(result.ok, true);
  assert.deepEqual(result.transactions, [
    {
      date: "2027-12-31",
      amount: 0.01,
      type: "expense",
      description: "A & B",
      externalId: "0008",
    },
    {
      date: "2028-01-01",
      amount: 0.01,
      type: "income",
      description: "Estorno",
      externalId: "0009",
    },
  ]);
});

test("CSV com 5000 pagamentos conserva quantidade, IDs e centavos", () => {
  const rows = Array.from(
    { length: 5000 },
    (_, i) => `01/01/2028,-1.25,${String(i).padStart(5, "0")},Loja`,
  );
  const result = parseStatement("sintetico.csv", [header, ...rows].join("\n"));
  assert.equal(result.ok, true);
  assert.equal(result.transactions.length, 5000);
  assert.equal(
    new Set(result.transactions.map((t) => t.externalId)).size,
    5000,
  );
  assert.equal(
    result.transactions.reduce(
      (sum, t) =>
        sum + (t.type === "expense" ? -1 : 1) * Math.round(t.amount * 100),
      0,
    ),
    -625000,
  );
});

test("D3 • um movimento fora da escala ou do limite bloqueia o extrato inteiro", () => {
  for (const raw of ["1.005", "-0.001", "10000000000", "9999999999.9900001"]) {
    const result = parseStatement(
      "sintetico.csv",
      header + "\n29/02/2028,10,001,A\n29/02/2028," + raw + ",002,B",
    );
    assert.equal(result.ok, false);
    assert.match(result.error, /valor.*linha 3/i);
  }
});
test("D3 • OFX misto bloqueia confirmação parcial", () => {
  const content = ["10.00", "erro"]
    .map((x) => "<STMTTRN><DTPOSTED>20280101<TRNAMT>" + x + "</STMTTRN>")
    .join("");
  assert.equal(parseStatement("teste.ofx", content).ok, false);
});
