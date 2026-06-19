import type { Transaction } from "@/types/transaction";

export const plannedEntryTypes = ["income", "expense"] as const;
export const plannedRecurrences = ["once", "monthly"] as const;

export type PlannedEntryType = (typeof plannedEntryTypes)[number];
export type PlannedRecurrence = (typeof plannedRecurrences)[number];

export type PlannedExpense = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  amount: number | string;
  type: PlannedEntryType;
  recurrence: PlannedRecurrence;
  expected_date: string;
  recurrence_end_date: string | null;
  created_at: string;
  updated_at: string;
};

export type PlannedExpenseOverride = {
  id: string;
  user_id: string;
  planned_expense_id: string;
  month: string;
  title: string | null;
  description: string | null;
  amount: number | string | null;
  expected_date: string | null;
  is_skipped: boolean;
  created_at: string;
  updated_at: string;
};

export type ForecastRisk = "success" | "low" | "negative";

export type ForecastPlannedItem = {
  id: string;
  sourceId: string;
  overrideId: string | null;
  title: string;
  description: string | null;
  amount: number;
  type: PlannedEntryType;
  recurrence: PlannedRecurrence;
  expectedDate: string;
  month: string;
  isOverride: boolean;
};

export type ForecastMonth = {
  key: string;
  label: string;
  startDate: string;
  endDate: string;
  transactionIncome: number;
  transactionExpenses: number;
  plannedIncome: number;
  plannedExpenses: number;
  income: number;
  expenses: number;
  plannedItems: ForecastPlannedItem[];
  projectedBalance: number;
  risk: ForecastRisk;
};

export type ForecastInput = {
  transactions: Transaction[];
  plannedExpenses: PlannedExpense[];
  plannedExpenseOverrides: PlannedExpenseOverride[];
};
