import type { Transaction } from "@/types/transaction";

export const plannedEntryTypes = ["income", "expense"] as const;
export const plannedRecurrences = ["once", "monthly", "yearly"] as const;

export type PlannedEntryType = (typeof plannedEntryTypes)[number];
export type PlannedRecurrence = (typeof plannedRecurrences)[number];

export const recurrenceLabels: Record<PlannedRecurrence, string> = {
  once: "Uma vez",
  monthly: "Mensal",
  yearly: "Anual",
};

export function formatRecurrenceLabel(
  recurrence: PlannedRecurrence,
  interval: number
): string {
  if (recurrence === "once") return "Uma vez";
  if (recurrence === "yearly") return "Anual";
  const presets: Record<number, string> = {
    1: "Mensal",
    2: "Bimestral",
    3: "Trimestral",
    6: "Semestral",
  };
  return presets[interval] ?? `A cada ${interval} meses`;
}

export type PlannedExpense = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  amount: number | string;
  type: PlannedEntryType;
  recurrence: PlannedRecurrence;
  recurrence_interval: number;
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

// Faixas de comprometimento da renda (Fase 4): saudável / atenção / alto risco / crítico.
export type ForecastRisk = "healthy" | "attention" | "risk" | "critical";

export const forecastRiskLabels: Record<ForecastRisk, string> = {
  healthy: "Saudável",
  attention: "Atenção",
  risk: "Alto risco",
  critical: "Crítico",
};

export type ForecastPlannedItem = {
  id: string;
  sourceId: string;
  overrideId: string | null;
  title: string;
  description: string | null;
  amount: number;
  type: PlannedEntryType;
  recurrence: PlannedRecurrence;
  recurrenceInterval: number;
  expectedDate: string;
  month: string;
  isOverride: boolean;
};

export type ForecastMonth = {
  cashDays?: { date: string; income: number; expenses: number }[];
  asOf?: string;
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
  // Comprometimento da renda (despesas / receita); null quando não há receita prevista.
  commitment: number | null;
  // Saldo acumulado entrando e saindo do mês (a partir do saldo atual das contas).
  startingBalance: number;
  cumulativeBalance: number;
  risk: ForecastRisk;
};

export type ForecastInput = {
  reference?: Date;
  transactions: Transaction[];
  plannedExpenses: PlannedExpense[];
  plannedExpenseOverrides: PlannedExpenseOverride[];
  startingBalance?: number;
};
