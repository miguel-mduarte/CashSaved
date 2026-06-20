import { ForecastInsights } from "@/components/forecast/forecast-insights";
import { ForecastSummary } from "@/components/forecast/forecast-summary";
import { ForecastTimeline } from "@/components/forecast/forecast-timeline";
import { InstallmentSimulator } from "@/components/forecast/installment-simulator";
import { PlannedExpenseForm } from "@/components/forecast/planned-expense-form";
import { PlannedExpensesList } from "@/components/forecast/planned-expenses-list";
import type { ForecastMonth, PlannedExpense } from "@/types/forecast";

type ForecastPageProps = {
  months: ForecastMonth[];
  plannedExpenses: PlannedExpense[];
  startingBalance: number;
  statusMessage?: string;
};

export function ForecastPage({
  months,
  plannedExpenses,
  startingBalance,
  statusMessage,
}: ForecastPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Previsão financeira
        </h1>
        <p className="text-sm text-muted-foreground">
          Visualize os próximos meses considerando transações, receitas
          previstas e despesas planejadas.
        </p>
      </div>

      {statusMessage ? (
        <div className="rounded-3xl border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          {statusMessage}
        </div>
      ) : null}

      <ForecastInsights months={months} />

      <ForecastTimeline months={months} />

      <InstallmentSimulator months={months} startingBalance={startingBalance} />

      <div className="grid gap-6 xl:grid-cols-[minmax(320px,420px)_1fr]">
        <PlannedExpenseForm />
        <PlannedExpensesList plannedExpenses={plannedExpenses} />
      </div>

      <ForecastSummary months={months} />
    </div>
  );
}
