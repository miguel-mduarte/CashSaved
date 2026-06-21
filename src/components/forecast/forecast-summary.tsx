"use client";

import { useState } from "react";
import {
  ChevronDown,
  Pencil,
  Repeat2,
  RotateCcw,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  deletePlannedExpenseOverride,
  upsertPlannedExpenseOverride,
} from "@/actions/forecast";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { ForecastMonth, ForecastPlannedItem } from "@/types/forecast";
import { formatRecurrenceLabel } from "@/types/forecast";

function riskStyles(risk: ForecastMonth["risk"]) {
  if (risk === "critical") {
    return {
      card: "border-destructive/50",
      amount: "text-destructive",
      badge: "bg-destructive/10 text-destructive",
      label: "Crítico",
      healthy: false,
    };
  }

  if (risk === "risk") {
    return {
      card: "border-orange-500/40",
      amount: "text-orange-500",
      badge: "bg-orange-500/10 text-orange-600",
      label: "Alto risco",
      healthy: false,
    };
  }

  if (risk === "attention") {
    return {
      card: "border-yellow-500/40",
      amount: "text-yellow-600",
      badge: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
      label: "Atenção",
      healthy: false,
    };
  }

  return {
    card: "border-border",
    amount: "text-success",
    badge: "bg-success/10 text-success",
    label: "Saudável",
    healthy: true,
  };
}

function EditMonthlyPlannedItemDialog({
  item,
}: {
  item: ForecastPlannedItem;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          title="Ajustar apenas este mes"
          aria-label={`Ajustar ${item.title} apenas neste mes`}
        >
          <Pencil className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ajustar este mes</DialogTitle>
          <DialogDescription>
            Altere apenas esta ocorrencia. O planejamento recorrente continua
            igual nos outros meses.
          </DialogDescription>
        </DialogHeader>
        <form action={upsertPlannedExpenseOverride}>
          <input type="hidden" name="planned_expense_id" value={item.sourceId} />
          <input type="hidden" name="month" value={item.month} />
          <FieldGroup className="gap-5">
            <Field>
              <FieldLabel htmlFor={`override-title-${item.id}`}>
                Titulo
              </FieldLabel>
              <Input
                id={`override-title-${item.id}`}
                name="title"
                defaultValue={item.title}
              />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor={`override-amount-${item.id}`}>
                  Valor deste mes
                </FieldLabel>
                <CurrencyInput
                  id={`override-amount-${item.id}`}
                  name="amount"
                  defaultValue={item.amount}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor={`override-date-${item.id}`}>
                  Data deste mes
                </FieldLabel>
                <DatePicker
                  id={`override-date-${item.id}`}
                  name="expected_date"
                  defaultValue={item.expectedDate}
                />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor={`override-description-${item.id}`}>
                Descricao
              </FieldLabel>
              <Textarea
                id={`override-description-${item.id}`}
                name="description"
                rows={3}
                defaultValue={item.description ?? ""}
              />
            </Field>
            <DialogFooter className="gap-2 sm:justify-between">
              {item.isOverride ? (
                <Button
                  type="submit"
                  variant="outline"
                  form={`reset-override-${item.id}`}
                >
                  <RotateCcw className="size-4" />
                  Voltar ao padrao
                </Button>
              ) : null}
              <Button type="submit">Salvar ajuste</Button>
            </DialogFooter>
          </FieldGroup>
        </form>
        {item.isOverride ? (
          <form
            id={`reset-override-${item.id}`}
            action={deletePlannedExpenseOverride}
          >
            <input
              type="hidden"
              name="planned_expense_id"
              value={item.sourceId}
            />
            <input type="hidden" name="month" value={item.month} />
          </form>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function PlannedItemRow({ item }: { item: ForecastPlannedItem }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-muted/30 px-3 py-2">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate font-medium">{item.title}</span>
          {item.recurrence !== "once" ? (
            <span className="inline-flex items-center gap-1 rounded-3xl bg-background px-2 py-0.5 text-xs text-muted-foreground">
              <Repeat2 className="size-3" />
              {formatRecurrenceLabel(item.recurrence, item.recurrenceInterval)}
            </span>
          ) : null}
          {item.isOverride ? (
            <span className="rounded-3xl bg-foreground/10 px-2 py-0.5 text-xs text-muted-foreground">
              ajustado
            </span>
          ) : null}
        </div>
        <div className="mt-1 text-xs text-muted-foreground">
          {formatDate(item.expectedDate)}
        </div>
      </div>
      <div
        className={cn(
          "shrink-0 text-sm font-semibold",
          item.type === "income" ? "text-success" : "text-destructive"
        )}
      >
        {formatCurrency(item.amount)}
      </div>
      {item.recurrence === "monthly" && item.recurrenceInterval === 1 ? (
        <EditMonthlyPlannedItemDialog item={item} />
      ) : null}
    </div>
  );
}

const riskDotColor: Record<ForecastMonth["risk"], string> = {
  healthy: "bg-success",
  attention: "bg-yellow-500",
  risk: "bg-orange-500",
  critical: "bg-destructive",
};

function MonthDetail({ month }: { month: ForecastMonth }) {
  const styles = riskStyles(month.risk);

  return (
    <div className="space-y-4 text-sm">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <TrendingUp className="size-3 text-success" />
            Receitas
          </div>
          <div className="mt-1 font-semibold text-success">
            {formatCurrency(month.income)}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            {formatCurrency(month.transactionIncome)} registradas +{" "}
            {formatCurrency(month.plannedIncome)} previstas
          </div>
        </div>
        <div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <TrendingDown className="size-3 text-destructive" />
            Despesas
          </div>
          <div className="mt-1 font-semibold text-destructive">
            {formatCurrency(month.expenses)}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            {formatCurrency(month.transactionExpenses)} registradas +{" "}
            {formatCurrency(month.plannedExpenses)} planejadas
          </div>
        </div>
      </div>

      {month.plannedItems.length > 0 ? (
        <div className="space-y-2">
          {month.plannedItems.map((item) => (
            <PlannedItemRow key={item.id} item={item} />
          ))}
        </div>
      ) : null}

      <div className="border-t pt-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <div className="text-xs text-muted-foreground">Saldo do mês</div>
            <div className={cn("mt-1 text-xl font-semibold", styles.amount)}>
              {formatCurrency(month.projectedBalance)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Saldo acumulado</div>
            <div
              className={cn(
                "mt-1 text-xl font-semibold",
                month.cumulativeBalance >= 0
                  ? "text-foreground"
                  : "text-destructive"
              )}
            >
              {formatCurrency(month.cumulativeBalance)}
            </div>
          </div>
        </div>
        {month.commitment !== null ? (
          <div className="mt-3">
            <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
              <span>Comprometimento da renda</span>
              <span className={cn("font-medium", styles.badge.split(" ")[1])}>
                {Math.round(month.commitment * 100)}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  month.risk === "critical"
                    ? "bg-destructive"
                    : month.risk === "risk"
                      ? "bg-orange-500"
                      : month.risk === "attention"
                        ? "bg-yellow-500"
                        : "bg-success"
                )}
                style={{
                  width: `${Math.min(100, Math.round(month.commitment * 100))}%`,
                }}
              />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

// Célula do calendário: nome do mês + situação resumida (cor + saldo). Abre o
// detalhe completo do mês ao tocar.
function MonthCell({ month }: { month: ForecastMonth }) {
  const styles = riskStyles(month.risk);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex flex-col gap-1.5 rounded-2xl border bg-card p-3 text-left transition-colors hover:bg-muted/40",
            styles.card
          )}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="truncate text-xs font-medium capitalize">
              {month.label}
            </span>
            <span
              className={cn(
                "size-2 shrink-0 rounded-full",
                riskDotColor[month.risk]
              )}
            />
          </div>
          <span
            className={cn(
              "text-sm font-semibold tabular-nums",
              month.cumulativeBalance >= 0
                ? "text-foreground"
                : "text-destructive"
            )}
          >
            {formatCurrency(month.cumulativeBalance)}
          </span>
          <span
            className={cn(
              "text-[10px] font-medium",
              styles.badge.split(" ")[1]
            )}
          >
            {styles.label}
          </span>
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="capitalize">{month.label}</DialogTitle>
          <DialogDescription>
            {month.startDate} ate {month.endDate}
          </DialogDescription>
        </DialogHeader>
        <MonthDetail month={month} />
      </DialogContent>
    </Dialog>
  );
}

const FORECAST_COLLAPSED_COUNT = 4;

export function ForecastSummary({ months }: { months: ForecastMonth[] }) {
  const [expanded, setExpanded] = useState(false);
  const visibleMonths = expanded
    ? months
    : months.slice(0, FORECAST_COLLAPSED_COUNT);
  const hiddenCount = months.length - FORECAST_COLLAPSED_COUNT;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Previsão dos próximos 12 meses</CardTitle>
        <CardDescription>Toque em um mês para ver os detalhes.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {visibleMonths.map((month) => (
            <MonthCell key={month.key} month={month} />
          ))}
        </div>
        {hiddenCount > 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="mt-3 w-full"
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? "Ver menos" : `Ver mais ${hiddenCount} meses`}
            <ChevronDown
              className={cn(
                "size-4 transition-transform",
                expanded && "rotate-180"
              )}
            />
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
