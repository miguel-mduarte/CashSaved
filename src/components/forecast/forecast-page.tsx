import { reconcileOccurrence } from "@/actions/forecast";
import type { PlannedExpenseOverride } from "@/types/forecast";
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
  warning: string;
  overdue: boolean;
  overrides: PlannedExpenseOverride[];
  statusMessage?: string;
};

export function ForecastPage({
  months,
  plannedExpenses,
  statusMessage,
  warning,
  overdue,
  overrides,
}: ForecastPageProps) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Previsão financeira
          </h1>
          <p className="text-sm text-muted-foreground">
            A projeção usa o saldo de abertura, os lançamentos em conta e as
            previsões em aberto. Confirme as baixas para não contar o mesmo
            compromisso duas vezes.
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

      {warning && (
        <p role="alert">
          {warning}{" "}
          <Link className="underline" href="/dashboard/accounts">
            Contas
          </Link>{" "}
          ·{" "}
          <Link className="underline" href="/dashboard/transactions">
            Transações
          </Link>
        </p>
      )}
      {overdue && (
        <p role="alert">
          Confira as previsões vencidas antes de simular. Corrija as datas ou
          confirme os lançamentos já realizados.
        </p>
      )}
      <details className="rounded-lg border p-3 text-sm">
        <summary className="cursor-pointer">
          Conciliar previsões com lançamentos
        </summary>
        <p className="my-2">
          Marque apenas o que já foi registrado em Transações. A baixa retira
          esta ocorrência da projeção sem criar um lançamento.
        </p>
        {months.map((month) => {
          const entries = month.plannedItems.map((i) => ({
            id: i.sourceId,
            title: i.title,
            done: false,
            day: i.expectedDate,
          }));
          for (const o of overrides.filter(
            (o) => o.month === month.startDate && o.is_skipped
          )) {
            const plan = plannedExpenses.find(
              (p) => p.id === o.planned_expense_id
            );
            if (plan)
              entries.push({
                id: plan.id,
                title: plan.title,
                done: true,
                day: month.key,
              });
          }
          return entries.map((e) => (
            <form
              className="flex flex-wrap justify-between gap-2 py-2"
              key={month.key + e.id}
              action={reconcileOccurrence}
            >
              <input type="hidden" name="planned_expense_id" value={e.id} />
              <input type="hidden" name="month" value={month.startDate} />
              <span>
                {e.day} · {e.title}
              </span>
              <Button
                variant="outline"
                size="sm"
                name="settled"
                value={e.done ? "no" : "yes"}
                type="submit"
              >
                {e.done ? "Desfazer baixa" : "Já lançado"}
              </Button>
            </form>
          ));
        })}
      </details>
      {!warning && !overdue && (
        <>
          <ForecastInsights months={months} />

          <ForecastTimeline months={months} />
        </>
      )}

      <PlannedExpensesList plannedExpenses={plannedExpenses} />

      {!warning && <ForecastSummary months={months} />}
    </div>
  );
}
