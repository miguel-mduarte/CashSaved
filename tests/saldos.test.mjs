import { test } from "node:test";
import assert from "node:assert/strict";
import { businessDay } from "@/lib/civil-date.ts";
import { projectCash } from "@/lib/cash.ts";
import { compareInstallmentScenarios } from "@/lib/installment-simulator.ts";
const today = "2028-03-15";
const tx = (amount, date = "2028-03-02", type = "expense") => ({
  account_id: "a",
  amount,
  type,
  transaction_date: date,
});
const run = (
  transactions = [],
  initial_balance = 1000,
  opening_date = "2028-01-01",
  plans = [],
  overrides = [],
) =>
  projectCash(
    {
      accounts: [{ id: "a", initial_balance, opening_date }],
      transactions,
      plans,
      overrides,
    },
    today,
  );
const buy = (p, totalAmount = 900) =>
  compareInstallmentScenarios({
    baseMonths: p.months,
    startingBalance: p.startingBalance,
    totalAmount,
    purchaseDate: today,
    options: [1],
  });
test("D7 • fuso e histórico inclusive na abertura", () => {
  assert.equal(businessDay(new Date("2028-03-01T01:00Z")), "2028-02-29");
  const p = run([tx(200, "2028-02-29")]);
  assert.equal(p.startingBalance, 800);
  assert.equal(buy(p).recommended, null);
  assert.equal(
    run([tx(200)], 800, "2028-03-10").months[0].cumulativeBalance,
    800,
  );
  assert.equal(
    run([tx(200)], 800, "2028-03-02").months[0].cumulativeBalance,
    600,
  );
});
test("D7 • líquido do extrato entra uma vez e 5000 saídas conservam centavos", () => {
  assert.equal(
    run([tx(1000, today, "income"), tx(200)], 0).months[0].cumulativeBalance,
    800,
  );
  assert.equal(
    run(Array.from({ length: 5000 }, () => tx("0.01"))).months[0]
      .cumulativeBalance,
    950,
  );
});
test("D7 • receita futura não financia compra de hoje", () => {
  const p = run([tx(1000, "2028-03-30", "income")], 0);
  assert.equal(buy(p, 500).recommended, null);
  assert.equal(buy(p, 500).scenarios[0].worstRisk, "critical");
  assert.equal(
    buy(run([tx(1000, today, "income")], 0), 500).recommended.installments,
    1,
  );
});
test("D7 • vínculo e abertura incertos bloqueiam conselho", () => {
  assert.ok(run([], 0, null).warning);
  assert.ok(run([{ ...tx(2), account_id: null }]).warning);
});
test("D7 • 1001 movimentos não tornam uma compra inviável em viável", () => {
  const p = run(
    Array.from({ length: 1001 }, () => tx(1)),
    2000,
  );
  assert.equal(p.accounts[0].currentBalance, 999);
  assert.equal(buy(p, 1000).recommended, null);
});
test("D7 • baixa explícita remove só a ocorrência e a fatura debita uma vez", () => {
  const plan = {
    id: "p",
    type: "expense",
    amount: 200,
    expected_date: "2028-03-02",
    recurrence: "monthly",
    recurrence_interval: 1,
  };
  const payment = { ...tx(200), invoice_entry: true };
  const card = {
    ...tx(200),
    account_id: null,
    credit_card_id: "c",
    invoice_entry: true,
  };
  const p = run(
    [payment, card],
    1000,
    "2028-03-01",
    [plan],
    [{ planned_expense_id: "p", month: "2028-03-01", is_skipped: true }],
  );
  assert.equal(p.warning, "");
  assert.equal(p.overdue, false);
  assert.equal(p.months[0].cumulativeBalance, 800);
  assert.equal(p.months[1].cumulativeBalance, 600);
  assert.ok(run([payment], 1000, "2028-03-01", [plan]).overdue);
});
test("D7 • parcela de abril vence no dia 30 e não usa crédito futuro nesse dia", () => {
  const p = run([tx(100, "2028-04-30", "income")], 50);
  const comparison = compareInstallmentScenarios({
    baseMonths: p.months,
    startingBalance: p.startingBalance,
    totalAmount: 100,
    purchaseDate: "2028-03-31",
    options: [2],
  });
  assert.equal(comparison.scenarios[0].minCumulativeBalance, -50);
  assert.equal(comparison.recommended, null);
});
test("D7 • uma resposta parcial ou erro de consulta não vira saldo zero", async () => {
  const { readCash } = await import("@/lib/cash-read.tsx");
  for (const rpc of [
    async () => ({ data: { accounts: [] } }),
    async () => ({ error: { message: "erro" } }),
    async () => {
      throw Error("rede");
    },
  ])
    assert.equal(await readCash({ rpc }), null);
});
