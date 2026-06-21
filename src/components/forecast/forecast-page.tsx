import Link from "next/link";
import { CalendarPlus, Calculator } from "lucide-react";
import { ForecastInsights } from "@/components/forecast/forecast-insights";
import { ForecastSummary } from "@/components/forecast/forecast-summary";
import { ForecastTimeline } from "@/components/forecast/forecast-timeline";
import { PlannedExpenseForm } from "@/components/forecast/planned-expense-form";
import { PlannedExpensesList } from "@/components/forecast/planned-expenses-list";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/ui/form-dialog";
import { StatusBanner } from "@/components/ui/status-banner";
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
  statusMessage,
}: ForecastPageProps) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Previsão financeira
          </h1>
          <p className="text-sm text-muted-foreground">
            Visualize os próximos meses considerando transações, receitas
            previstas e despesas planejadas.
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <FormDialog
            title="Novo planejamento"
            description="Cadastre uma receita prevista ou despesa planejada."
            trigger={
              <Button className="flex-[2] sm:flex-none">
                <CalendarPlus className="size-4" />
                Novo planejamento
              </Button>
            }
          >
            <PlannedExpenseForm embedded />
          </FormDialog>
          <Button asChild variant="outline" className="flex-[1] sm:flex-none">
            <Link href="/dashboard/simulator">
              <Calculator className="size-4" />
              Simulador
            </Link>
          </Button>
        </div>
      </div>

      <StatusBanner message={statusMessage} />

      <ForecastInsights months={months} />

      <ForecastTimeline months={months} />

      <PlannedExpensesList plannedExpenses={plannedExpenses} />

      <ForecastSummary months={months} />
    </div>
  );
}
