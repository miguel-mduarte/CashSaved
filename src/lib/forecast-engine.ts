import { sumMoney, cents } from "@/lib/money";
import { formatMonth } from "@/lib/formatters";
import type {
  ForecastInput,
  ForecastMonth,
  ForecastPlannedItem,
  ForecastRisk,
  PlannedExpense,
  PlannedExpenseOverride,
} from "@/types/forecast";

function toDateValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}`;
}

function dateFromValue(value: string) {
  const [year, month, day] = value.split("-").map(Number);

  return new Date(year, month - 1, day);
}

function amount(value: number | string) {
  return Number(value);
}

function dayOfMonth(value: string) {
  return dateFromValue(value).getDate();
}

function daysInMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

function occurrenceDate(entry: PlannedExpense, monthStart: Date) {
  const day = Math.min(
    dayOfMonth(entry.expected_date),
    daysInMonth(monthStart)
  );

  return toDateValue(
    new Date(monthStart.getFullYear(), monthStart.getMonth(), day)
  );
}

function occursInMonth(entry: PlannedExpense, monthStart: Date) {
  const key = monthKey(monthStart);

  if (entry.recurrence === "once") {
    return entry.expected_date.startsWith(key);
  }

  // Eventos anuais ocorrem no mesmo mês-do-ano da data prevista.
  if (entry.recurrence === "yearly") {
    const entryStart = dateFromValue(entry.expected_date);

    if (monthStart.getMonth() !== entryStart.getMonth()) {
      return false;
    }

    const entryStartKey = entry.expected_date.slice(0, 7);
    const entryEndKey = entry.recurrence_end_date?.slice(0, 7);

    return key >= entryStartKey && (!entryEndKey || key <= entryEndKey);
  }

  // Eventos mensais com intervalo: a cada N meses a partir da data de início.
  const interval = entry.recurrence_interval ?? 1;
  const entryStart = dateFromValue(entry.expected_date);
  const monthsDiff =
    (monthStart.getFullYear() - entryStart.getFullYear()) * 12 +
    (monthStart.getMonth() - entryStart.getMonth());

  if (monthsDiff < 0 || monthsDiff % interval !== 0) {
    return false;
  }

  const entryEndKey = entry.recurrence_end_date?.slice(0, 7);

  return !entryEndKey || key <= entryEndKey;
}

function overrideBySourceAndMonth(overrides: PlannedExpenseOverride[]) {
  return new Map(
    overrides.map((override) => [
      `${override.planned_expense_id}:${override.month.slice(0, 7)}`,
      override,
    ])
  );
}

function plannedItemForMonth({
  entry,
  monthStart,
  override,
}: {
  entry: PlannedExpense;
  monthStart: Date;
  override?: PlannedExpenseOverride;
}): ForecastPlannedItem | null {
  if (override?.is_skipped) {
    return null;
  }

  const key = monthKey(monthStart);
  const itemAmount =
    override?.amount === null || override?.amount === undefined
      ? amount(entry.amount)
      : amount(override.amount);

  return {
    id: `${entry.id}:${key}`,
    sourceId: entry.id,
    overrideId: override?.id ?? null,
    title: override?.title || entry.title,
    description: override?.description ?? entry.description,
    amount: itemAmount,
    type: entry.type,
    recurrence: entry.recurrence,
    recurrenceInterval: entry.recurrence_interval ?? 1,
    expectedDate: override?.expected_date || occurrenceDate(entry, monthStart),
    month: toDateValue(monthStart),
    isOverride: Boolean(override),
  };
}

// Faixas de comprometimento da renda (Fase 4) + guarda de saldo acumulado negativo.
export function moneyRisk(
  income: number,
  expenses: number,
  cumulativeBalance: number
): ForecastRisk {
  if (cumulativeBalance < 0) return "critical";
  if (income <= 0) return "healthy";
  const spent = BigInt(cents(expenses)) * BigInt(100);
  const earned = BigInt(cents(income));
  return classifyRisk((limit) => {
    const threshold = earned * BigInt(limit);
    return spent === threshold ? 0 : spent > threshold ? 1 : -1;
  });
}

function classifyRisk(compare: (percent: number) => number): ForecastRisk {
  if (compare(110) > 0) return "critical";
  if (compare(95) >= 0) return "risk";
  if (compare(80) >= 0) return "attention";
  return "healthy";
}

export function riskFor({
  commitment,
  cumulativeBalance,
}: {
  commitment: number | null;
  cumulativeBalance: number;
}): ForecastRisk {
  if (cumulativeBalance < 0) {
    return "critical";
  }

  return commitment === null
    ? "healthy"
    : classifyRisk((limit) => commitment - limit / 100);
}

export function getForecastRange(months = 12, now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + months, 1);

  return {
    start,
    end,
    startDate: toDateValue(start),
    endDate: toDateValue(end),
  };
}

export function buildForecast({
  transactions,
  plannedExpenses,
  plannedExpenseOverrides,
  startingBalance = 0,
}: ForecastInput): ForecastMonth[] {
  const range = getForecastRange();
  const overrides = overrideBySourceAndMonth(plannedExpenseOverrides);

  const base = Array.from({ length: 12 }, (_, index) => {
    const start = new Date(
      range.start.getFullYear(),
      range.start.getMonth() + index,
      1
    );
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    const key = monthKey(start);

    const monthTransactions = transactions.filter((transaction) =>
      transaction.transaction_date.startsWith(key)
    );
    const plannedItems = plannedExpenses
      .filter((plannedExpense) => occursInMonth(plannedExpense, start))
      .map((plannedExpense) =>
        plannedItemForMonth({
          entry: plannedExpense,
          monthStart: start,
          override: overrides.get(`${plannedExpense.id}:${key}`),
        })
      )
      .filter((item): item is ForecastPlannedItem => Boolean(item));
    const transactionIncome = sumMoney(
      monthTransactions
        .filter((transaction) => transaction.type === "income")
        .map((transaction) => transaction.amount)
    );
    const transactionExpenses = sumMoney(
      monthTransactions
        .filter((transaction) => transaction.type === "expense")
        .map((transaction) => transaction.amount)
    );
    const plannedIncome = sumMoney(
      plannedItems
        .filter((item) => item.type === "income")
        .map((item) => item.amount)
    );
    const plannedExpensesTotal = sumMoney(
      plannedItems
        .filter((item) => item.type === "expense")
        .map((item) => item.amount)
    );
    const income = sumMoney([transactionIncome, plannedIncome]);
    const expenses = sumMoney([transactionExpenses, plannedExpensesTotal]);
    const projectedBalance = sumMoney([income, -expenses]);
    const commitment = income > 0 ? expenses / income : null;

    plannedItems.sort((first, second) =>
      first.expectedDate.localeCompare(second.expectedDate)
    );

    return {
      key,
      label: formatMonth(start),
      startDate: toDateValue(start),
      endDate: toDateValue(end),
      transactionIncome,
      transactionExpenses,
      plannedIncome,
      plannedExpenses: plannedExpensesTotal,
      income,
      expenses,
      plannedItems,
      projectedBalance,
      commitment,
    };
  });

  // Segundo passo: acumula o saldo a partir do saldo atual das contas.
  let running = startingBalance;

  return base.map((month) => {
    const monthStartingBalance = running;
    const cumulativeBalance = sumMoney([running, month.projectedBalance]);
    running = cumulativeBalance;

    return {
      ...month,
      startingBalance: monthStartingBalance,
      cumulativeBalance,
      risk: moneyRisk(month.income, month.expenses, cumulativeBalance),
    };
  });
}
