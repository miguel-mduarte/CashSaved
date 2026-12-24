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

test("D4 • bloqueia datas inexistentes e movimentos truncados com posição", () => {
  for (const [name, lines, position] of [
    ["a.csv", header + "\n28/02/2027,10,1,A\n29/02/2027,-20,2,B", "linha 3"],
    ["a.csv", header + "\n28/02/2027,10,1,A\n2027-02-28,-20,2,B", "linha 3"],
    ["a.csv", header + "\n28/02/2027,10,1,A\n28/02/2027,-20", "linha 3"],
    [
      "inter.csv",
      "Data Lançamento;Histórico;Descrição;Valor;Saldo\n31/04/2027;A;B;-5,00;0,00",
      "linha 2",
    ],
    [
      "picpay.csv",
      "Data;Hora;Tipo;Origem;Valor\n2027-13-01;01:00;A;B;R$ 1,00",
      "linha 2",
    ],
    ["a.ofx", "<STMTTRN><DTPOSTED>19000229<TRNAMT>5</STMTTRN>", "movimento 1"],
    [
      "a.pdf",
      "Detalhe dos movimentos\n29-02-2027 Teste\n12345678 R$ 10,00 R$ 20,00",
      "linha 2",
    ],
    [
      "a.pdf",
      "Detalhe dos movimentos\n01-01-2027 Incompleto\n02-01-2027 Teste 12345678 R$ 10,00 R$ 20,00",
      "linha 2",
    ],
  ]) {
    const result = parseStatement(name, lines);
    assert.equal(result.ok, false, name);
    assert.ok(result.error.includes(position), result.error);
  }
});
test("D4 • OFX preserva a data civil bancária", () => {
  const r = parseStatement(
    "a.ofx",
    "<STMTTRN><DTPOSTED>20000229235500[-3:BRT]<TRNAMT>5</STMTTRN>",
  );
  assert.equal(r.transactions[0].date, "2000-02-29");
});

import { reviewRows } from "@/lib/imports/review";
import { fitsAction } from "@/lib/imports/limits";

test("D5 • todas as ocorrências e todos os candidatos ficam disponíveis", () => {
  const row = {
    key: "1",
    title: "Café",
    amount: 2,
    date: "2026-01-02",
    type: "expense",
    external_id: null,
  };
  const candidates = ["1", "2", "3"].map((id) => ({
    ...row,
    id,
    version: "v",
    title: id === "3" ? "Manual" : row.title,
    same_destination: true,
    origin: null,
  }));
  const { conflicts } = reviewRows(
    ["1", "2", "3"].map((key) => ({ ...row, key })),
    candidates,
    "account:a",
  );
  assert.deepEqual(
    conflicts.map((c) => [
      c.occurrence,
      c.total,
      c.identical,
      c.candidates.length,
    ]),
    [
      [1, 3, 2, 3],
      [2, 3, 2, 3],
      [3, 3, 2, 3],
    ],
  );
  const bank = { ...row, external_id: "abc" };
  assert.match(
    reviewRows([bank, bank], [], "account:a").message,
    /linhas 1 e 2/,
  );
  const legacy = { ...candidates[0], external_id: "abc" };
  assert.match(reviewRows([bank], [legacy], "account:a").message, /incerta/);
  assert.match(
    reviewRows(
      [bank],
      [{ ...legacy, origin: "account:a", amount: 7 }],
      "account:a",
    ).message,
    /diferentes/,
  );
  assert.deepEqual(
    reviewRows([bank], [{ ...legacy, origin: "account:a" }], "account:a")
      .conflicts,
    [],
  );
});
test("D9 • verifica bytes de todas as decisões e preserva a revisão", async () => {
  const data = new FormData();
  data.set("transactions", "á".repeat(450000));
  assert.equal(await fitsAction(data), true);
  data.set("choices", "X".repeat(90000));
  assert.equal(await fitsAction(data), false);
  assert.equal(data.get("transactions").length, 450000);
});
