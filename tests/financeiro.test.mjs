import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calculateFinancialMetrics,
  getMonthRange,
} from "@/lib/financial-metrics";
import { calculateInvestmentMetrics } from "@/lib/investment-metrics";
import { parseOfx } from "@/lib/imports/parse-ofx";
import {
  parseBrazilianCurrency,
  toImportedTransaction,
} from "@/lib/imports/normalize";
import { splitCsvLine } from "@/lib/imports/parse-csv";

test("dezembro termina no limite exclusivo de janeiro", () => {
  const { startDate, endDate } = getMonthRange(new Date(2026, 11, 31));
  assert.deepEqual([startDate, endDate], ["2026-12-01", "2027-01-01"]);
});
test("saldo do período é líquido e categorias agrupam só despesas", () => {
  const m = calculateFinancialMetrics({
    transactions: [
      { type: "income", amount: "100.00" },
      { type: "expense", category_id: "a", amount: "25.25" },
      { type: "expense", category_id: "a", amount: "4.75" },
      { type: "expense", amount: 10 },
    ],
    categories: [{ id: "a", name: "Mercado" }],
  });
  assert.deepEqual(
    [m.monthlyIncome, m.monthlyExpense, m.monthlyBalance],
    [100, 40, 60],
  );
  assert.deepEqual(
    m.categoryBreakdown.map((x) => [x.name, x.amount, x.percentage]),
    [
      ["Mercado", 30, 75],
      ["Sem categoria", 10, 25],
    ],
  );
});
test("OFX separa sinal e valor, preserva FITID e ignora valor inválido", () => {
  const input =
    "<STMTTRN><DTPOSTED>20261231120000<TRNAMT>-10.25<FITID>001<NAME>A &amp; B</STMTTRN><STMTTRN><DTPOSTED>20261231<TRNAMT>erro</STMTTRN>";
  assert.deepEqual(parseOfx(input), [
    {
      date: "2026-12-31",
      description: "A & B",
      amount: 10.25,
      type: "expense",
      externalId: "001",
    },
  ]);
});
test("importação brasileira preserva centavos e rejeita lançamentos neutros", () => {
  assert.equal(parseBrazilianCurrency("−R$ 1.234,56"), -1234.56);
  for (const signedAmount of [0, null, NaN, Infinity])
    assert.equal(
      toImportedTransaction({
        date: "2026-01-01",
        description: "saldo",
        signedAmount,
      }),
      null,
    );
});
test("CSV mantém delimitador e aspas contidos na descrição", () => {
  assert.deepEqual(splitCsvLine('1;"Loja; ""A""";30,00', ";"), [
    "1",
    'Loja; "A"',
    "30,00",
  ]);
});
test("posição considera custos e venda parcial sem misturar dividendos", () => {
  const tx = (type, day, quantity, price, fees) => ({
    type,
    transaction_date: "2026-01-0" + day,
    asset_id: "a",
    portfolio_id: "p",
    quantity,
    price,
    fees,
  });
  const result = calculateInvestmentMetrics({
    assets: [{ id: "a" }],
    portfolios: [{ id: "p" }],
    transactions: [
      tx("sell", 2, 1, 15, 1),
      tx("buy", 1, 2, 10, 2),
      tx("dividend", 3, 0, 3, 0),
    ],
  });
  const [h] = result.holdings;
  assert.deepEqual(
    [
      h.quantity,
      h.average_cost,
      h.realized_pnl,
      result.totalInvested,
      result.totalIncome,
    ],
    [1, 11, 3, 11, 3],
  );
});

import { parseMoney, positiveMoney } from "@/lib/money";
test("D3 • escala, limites e sinal por campo", () => {
  for (const raw of [
    0,
    -1,
    "0,001",
    "1.005",
    "2,675",
    NaN,
    "1e2",
    Infinity,
    true,
    "10000000000",
    "9999999999.9900001",
  ])
    assert.equal(positiveMoney(raw), null);
  assert.equal(positiveMoney("9999999999,99"), 9999999999.99);
  assert.equal(positiveMoney("0.0100"), 0.01);
  assert.equal(parseMoney("-1.05", { allowNegative: true }), -1.05);
  assert.equal(parseMoney("-1.05"), null);
  assert.equal(parseMoney(0), 0);
});
test("D3 • painel concilia saldo e categoria em centavos", () => {
  const metrics = calculateFinancialMetrics({
    transactions: [0.3, 0.1, 0.2].map((amount, i) => ({
      type: i ? "expense" : "income",
      amount,
    })),
    categories: [],
  });
  assert.equal(metrics.monthlyBalance, 0);
  assert.equal(metrics.categoryBreakdown[0].amount, 0.3);
});
