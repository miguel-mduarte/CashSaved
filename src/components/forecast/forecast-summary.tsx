"use client";

import {
  AlertTriangle,
  Pencil,
  Repeat2,
  RotateCcw,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  deletePlannedExpenseOverride,
  upsertPlannedExpenseOverride,
} from "@/actions/forecast";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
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
                <Input
                  id={`override-amount-${item.id}`}
                  name="amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  defaultValue={item.amount}
                  required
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

export function ForecastSummary({ months }: { months: ForecastMonth[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Forecast dos proximos 12 meses</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 lg:grid-cols-2">
          {months.map((month) => {
            const styles = riskStyles(month.risk);

            return (
              <div
                key={month.key}
                className={cn(
                  "rounded-3xl border bg-card p-4 text-sm",
                  styles.card
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold capitalize">
                      {month.label}
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {month.startDate} ate {month.endDate}
                    </div>
                  </div>
                  <div
                    className={cn(
                      "inline-flex items-center gap-1 rounded-3xl px-2.5 py-1 text-xs font-medium",
                      styles.badge
                    )}
                  >
                    {styles.healthy ? (
                      <Wallet className="size-3" />
                    ) : (
                      <AlertTriangle className="size-3" />
                    )}
                    {styles.label}
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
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
                  <div className="mt-4 space-y-2">
                    {month.plannedItems.map((item) => (
                      <PlannedItemRow key={item.id} item={item} />
                    ))}
                  </div>
                ) : null}

                <div className="mt-4 border-t pt-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <div className="text-xs text-muted-foreground">
                        Saldo do mês
                      </div>
                      <div
                        className={cn(
                          "mt-1 text-xl font-semibold",
                          styles.amount
                        )}
                      >
                        {formatCurrency(month.projectedBalance)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">
                        Saldo acumulado
                      </div>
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
                        <span
                          className={cn("font-medium", styles.badge.split(" ")[1])}
                        >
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
          })}
        </div>
      </CardContent>
    </Card>
  );
}
