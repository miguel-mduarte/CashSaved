import { test } from "node:test";
import assert from "node:assert/strict";
import { buildForecast, riskFor } from "@/lib/forecast-engine";
import { simulateInstallment } from "@/lib/installment-simulator";

function base(t, extras = {}) {
  t.mock.timers.enable({
    apis: ["Date"],
    now: new Date(2028, 0, 12, 12).valueOf(),
  });
  return buildForecast({
    transactions: [],
    plannedExpenses: [],
    plannedExpenseOverrides: [],
    startingBalance: 100,
    ...extras,
  });
}
const recurring = {
  id: "p",
  type: "expense",
  amount: 30,
  expected_date: "2028-01-31",
  recurrence: "monthly",
};
test("a recorrência do dia 31 respeita fevereiro bissexto e volta ao dia original", (t) => {
  const months = base(t, { plannedExpenses: [recurring] });
  assert.equal(months.length, 12);
  assert.deepEqual(
    months.slice(0, 3).map((m) => m.plannedItems[0].expectedDate),
    ["2028-01-31", "2028-02-29", "2028-03-31"],
  );
  assert.equal(months[3].cumulativeBalance, -20);
  assert.equal(months[3].risk, "critical");
});
test("pular uma ocorrência não elimina a seguinte", (t) => {
  const months = base(t, {
    plannedExpenses: [recurring],
    plannedExpenseOverrides: [
      { planned_expense_id: "p", month: "2028-02-01", is_skipped: true },
    ],
  });
  assert.deepEqual(
    months.slice(0, 3).map((m) => m.cumulativeBalance),
    [70, 70, 40],
  );
});
test("risco respeita limites de comprometimento e prioriza saldo negativo", () => {
  for (const [commitment, expected] of [
    [0.79, "healthy"],
    [0.8, "attention"],
    [0.95, "risk"],
    [1.11, "critical"],
  ])
    assert.equal(riskFor({ commitment, cumulativeBalance: 1 }), expected);
  assert.equal(
    riskFor({ commitment: null, cumulativeBalance: -1 }),
    "critical",
  );
});
test("parcelamento conserva centavos e a linha de base", (t) => {
  const baseMonths = base(t);
  const original = structuredClone(baseMonths);
  const s = simulateInstallment({
    baseMonths,
    startingBalance: 100,
    totalAmount: 100,
    installments: 3,
    purchaseDate: "2028-01-12",
  });
  assert.deepEqual(
    s.affectedMonths.map((m) => m.installmentAmount),
    [33.33, 33.33, 33.34],
  );
  assert.equal(s.minCumulativeBalance, 0);
  assert.deepEqual(baseMonths, original);
});
test("parcelas fora da janela não são omitidas da contagem", (t) => {
  const s = simulateInstallment({
    baseMonths: base(t),
    startingBalance: 100,
    totalAmount: 90,
    installments: 3,
    purchaseDate: "2028-12-01",
  });
  assert.equal(s.installmentsBeyondHorizon, 2);
  assert.equal(s.affectedMonths.length, 1);
});

test("110% ainda é risco e razão ausente respeita o saldo", () => {
  for (const [commitment, expected] of [
    [1.1, "risk"],
    [1.1001, "critical"],
    [null, "healthy"],
  ])
    assert.equal(riskFor({ commitment, cumulativeBalance: 0 }), expected);
});
test("intervalo bimestral inclui o último dia permitido e encerra a série", (t) => {
  const months = base(t, {
    plannedExpenses: [
      {
        ...recurring,
        recurrence_interval: 2,
        recurrence_end_date: "2028-03-31",
      },
    ],
  });
  assert.deepEqual(
    months.flatMap((m) => m.plannedItems.map((i) => i.expectedDate)),
    ["2028-01-31", "2028-03-31"],
  );
});

import { compareInstallmentScenarios } from "@/lib/installment-simulator";
test("D3 • distribui o resto nas últimas parcelas e recusa prazos impossíveis", (t) => {
  const input = {
    baseMonths: base(t),
    startingBalance: 0.09,
    totalAmount: 0.09,
    purchaseDate: "2028-01-12",
  };
  const run = (installments) => simulateInstallment({ ...input, installments });
  assert.deepEqual(
    run(6).affectedMonths.map((m) => m.installmentAmount),
    [0.01, 0.01, 0.01, 0.02, 0.02, 0.02],
  );
  assert.equal(run(6).minCumulativeBalance, 0);
  for (const n of [0, -1, 1.5, 10, 49]) assert.throws(() => run(n), RangeError);
  assert.deepEqual(
    compareInstallmentScenarios({
      ...input,
      totalAmount: 0.03,
      options: [1, 3, 6, 12],
    }).scenarios.map((s) => s.installments),
    [1, 3],
  );
});
test("D3 • recomenda apenas prazos integralmente simulados", (t) => {
  const input = {
    baseMonths: base(t, { startingBalance: 120 }),
    startingBalance: 120,
    totalAmount: 480,
    purchaseDate: "2028-01-12",
    options: [1, 3, 6, 12, 48],
  };
  const result = compareInstallmentScenarios(input);
  assert.equal(result.recommended, null);
  assert.equal(result.hasSafeOption, false);
  assert.equal(result.betterStartMonth, null);
  assert.equal(result.scenarios.at(-1).amountBeyondHorizon, 360);
  assert.equal(
    compareInstallmentScenarios({ ...input, totalAmount: 12, options: [48] })
      .recommended,
    null,
  );
  assert.equal(
    compareInstallmentScenarios({ ...input, totalAmount: 12 }).recommended
      .installments,
    1,
  );
});
test("D3 • saldo e faixas de risco usam centavos", (t) => {
  base(t);
  for (const [income, expenses, risk] of [
    [0.3, [0.1, 0.2], "risk"],
    [1, [0.7, 0.1], "attention"],
    [3, [0.01, 2.84], "risk"],
    [1, [0.79], "healthy"],
    [1, [0.94], "attention"],
    [1, [1.1], "risk"],
    [1, [1.11], "critical"],
  ]) {
    const [month] = buildForecast({
      startingBalance: income === 0.3 ? 0 : 1,
      plannedExpenses: [],
      plannedExpenseOverrides: [],
      transactions: [income, ...expenses].map((amount, i) => ({
        type: i ? "expense" : "income",
        amount,
        transaction_date: "2028-01-12",
      })),
    });
    assert.equal(month.risk, risk);
    if (income === 0.3) assert.equal(month.cumulativeBalance, 0);
  }
});
import { distributeInstallments } from "@/lib/installment-simulator";
test("D3 • centavos exatos e parcelas positivas em todos os prazos", () => {
  for (let n = 1; n <= 48; n++)
    for (const c of [
      n,
      n + 1,
      2 * n - 1,
      999999999999,
      ...Array.from({ length: 10000 }, (_, i) => i + 1),
    ]) {
      if (n > c) {
        assert.throws(() => distributeInstallments(c / 100, n), RangeError);
        continue;
      }
      const values = distributeInstallments(c / 100, n).map((v) =>
        Math.round(v * 100),
      );
      assert.equal(values.length, n);
      assert.equal(
        values.reduce((a, b) => a + b, 0),
        c,
      );
      assert.ok(
        Math.min(...values) > 0 &&
          Math.max(...values) - Math.min(...values) <= 1,
      );
    }
});

import { isCivilDate } from "@/lib/civil-date";
test("D4 • calendário gregoriano sem normalizar dias excedentes", () => {
  for (const d of [
    "2027-02-29",
    "1900-02-29",
    "2028-04-31",
    "2027-13-01",
    "0000-01-01",
    "2027-00-10",
    "2027-01-00",
    null,
    "2027-1-1",
    "2027-02-28T00:00:00Z",
  ])
    assert.equal(isCivilDate(d), false);
  for (const d of [
    "2000-02-29",
    "2028-02-29",
    "2027-12-31",
    "2028-01-01",
    "2027-02-28",
  ])
    assert.equal(isCivilDate(d), true);
});

test("D4 • simulador rejeita data impossível antes de calcular", (t) => {
  const baseMonths = base(t);
  assert.throws(
    () =>
      simulateInstallment({
        baseMonths,
        startingBalance: 100,
        totalAmount: 10,
        installments: 2,
        purchaseDate: "2027-02-29",
      }),
    RangeError,
  );
});
