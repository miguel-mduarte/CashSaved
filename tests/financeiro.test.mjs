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
    currency: "BRL",
    transaction_date: "2026-01-0" + day,
    asset_id: "a",
    portfolio_id: "p",
    quantity,
    price,
    fees,
  });
  const result = calculateInvestmentMetrics({
    assets: [{ id: "a", currency: "BRL" }],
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
    ["1", "11", "3", "11", "3"],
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

const movement = (type, quantity, price, seq, fees = 0) => ({
  type,
  quantity: String(quantity),
  price: String(price),
  fees: String(fees),
  asset_id: "a",
  portfolio_id: "p",
  currency: "BRL",
  transaction_date: "2025-02-01",
  position_order: String(seq),
  created_at: "2025-02-01T00:00:00Z",
});
const metrics = (transactions) =>
  calculateInvestmentMetrics({
    transactions,
    assets: [{ id: "a", currency: "BRL" }],
    portfolios: [{ id: "p" }],
  });
test("D6 • zera frações e preserva o lucro e os proventos depois da saída", () => {
  const rows = [
    movement("buy", "0.1", 10, 1),
    movement("buy", "0.2", 10, 2),
    movement("sell", "0.3", 20, 3, 1),
    movement("dividend", 0, 10, 4, 2),
  ];
  const m = metrics(rows);
  assert.equal(m.holdingsCount, 0);
  assert.equal(m.realized, "2");
  assert.equal(m.totalIncome, "10");
  assert.equal(m.netIncome, "8");
  assert.deepEqual(metrics([...rows].reverse()), m);
  const reopened = metrics([...rows, movement("buy", 1, 40, 5)]);
  assert.equal(reopened.realized, "2");
  assert.equal(reopened.totalInvested, "40");
});
test("D6 • histórico incompleto, posição negativa ou moeda incompatível não geram totais", () => {
  const buy = movement("buy", 10, 1, 2);
  for (const rows of [
    [buy, movement("sell", 1, 3, 1)],
    [{ ...buy, currency: "USD" }],
    [{ ...buy, asset_id: "x" }],
    [{ ...buy, type: "split" }],
  ])
    assert.throws(() => metrics(rows));
});
test("D6 • mais de mil compras conservam as oito casas", () => {
  const rows = Array.from({ length: 1001 }, (_, i) =>
    movement("buy", "0.00000001", "0.00000001", i + 1),
  );
  assert.equal(metrics(rows).holdings[0].quantity, "0.00001001");
  assert.equal(
    metrics([movement("buy", "999999999999.99999999", 1, 1)]).totalInvested,
    "999999999999.99999999",
  );
});
