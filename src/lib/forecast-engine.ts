import { formatMonth } from "@/lib/formatters";
import type {
  ForecastInput,
  ForecastMonth,
  ForecastPlannedItem,
  ForecastRisk,
  PlannedExpense,
  PlannedExpenseOverride,
} from "@/types/forecast";

const lowBalanceThreshold = 300;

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
  const day = Math.min(dayOfMonth(entry.expected_date), daysInMonth(monthStart));

  return toDateValue(
    new Date(monthStart.getFullYear(), monthStart.getMonth(), day)
  );
}

function occursInMonth(entry: PlannedExpense, monthStart: Date) {
  const key = monthKey(monthStart);

  if (entry.recurrence === "once") {
    return entry.expected_date.startsWith(key);
  }

  const entryStartKey = entry.expected_date.slice(0, 7);
  const entryEndKey = entry.recurrence_end_date?.slice(0, 7);

  return key >= entryStartKey && (!entryEndKey || key <= entryEndKey);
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
    expectedDate: override?.expected_date || occurrenceDate(entry, monthStart),
    month: toDateValue(monthStart),
    isOverride: Boolean(override),
  };
}

function riskForBalance({
  projectedBalance,
  hasActivity,
}: {
  projectedBalance: number;
  hasActivity: boolean;
}): ForecastRisk {
  if (projectedBalance < 0) {
    return "negative";
  }

  if (hasActivity && projectedBalance < lowBalanceThreshold) {
    return "low";
  }

  return "success";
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
}: ForecastInput): ForecastMonth[] {
  const range = getForecastRange();
  const overrides = overrideBySourceAndMonth(plannedExpenseOverrides);

  return Array.from({ length: 12 }, (_, index) => {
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
    const transactionIncome = monthTransactions
      .filter((transaction) => transaction.type === "income")
      .reduce((total, transaction) => total + amount(transaction.amount), 0);
    const transactionExpenses = monthTransactions
      .filter((transaction) => transaction.type === "expense")
      .reduce((total, transaction) => total + amount(transaction.amount), 0);
    const plannedIncome = plannedItems
      .filter((item) => item.type === "income")
      .reduce((total, item) => total + item.amount, 0);
    const plannedExpensesTotal = plannedItems
      .filter((item) => item.type === "expense")
      .reduce((total, item) => total + item.amount, 0);
    const income = transactionIncome + plannedIncome;
    const expenses = transactionExpenses + plannedExpensesTotal;
    const projectedBalance = income - expenses;
    const hasActivity =
      transactionIncome > 0 ||
      transactionExpenses > 0 ||
      plannedIncome > 0 ||
      plannedExpensesTotal > 0;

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
      risk: riskForBalance({ projectedBalance, hasActivity }),
    };
  });
}
