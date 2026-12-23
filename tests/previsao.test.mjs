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
