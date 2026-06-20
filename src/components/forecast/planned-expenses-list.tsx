"use client";

import { Pencil, Repeat2, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  deletePlannedExpense,
  updatePlannedExpense,
} from "@/actions/forecast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { PlannedExpense, PlannedRecurrence } from "@/types/forecast";
import { formatRecurrenceLabel } from "@/types/forecast";

type RecurrenceOption =
  | "once"
  | "monthly:1"
  | "monthly:2"
  | "monthly:3"
  | "monthly:6"
  | "yearly"
  | "monthly:custom";

function toRecurrenceOption(
  recurrence: PlannedRecurrence,
  interval: number
): RecurrenceOption {
  if (recurrence === "once") return "once";
  if (recurrence === "yearly") return "yearly";
  const presets = [1, 2, 3, 6];
  if (presets.includes(interval)) return `monthly:${interval}` as RecurrenceOption;
  return "monthly:custom";
}

function parseOption(option: RecurrenceOption): {
  recurrence: PlannedRecurrence;
  interval: number | null;
} {
  if (option === "once") return { recurrence: "once", interval: null };
  if (option === "yearly") return { recurrence: "yearly", interval: null };
  if (option === "monthly:custom") return { recurrence: "monthly", interval: null };
  const interval = parseInt(option.split(":")[1], 10);
  return { recurrence: "monthly", interval };
}

function typeLabel(type: PlannedExpense["type"]) {
  return type === "income" ? "Receita" : "Despesa";
}

function EditPlannedExpenseDialog({
  plannedExpense,
}: {
  plannedExpense: PlannedExpense;
}) {
  const initialInterval = plannedExpense.recurrence_interval ?? 1;
  const [recurrenceOption, setRecurrenceOption] = useState<RecurrenceOption>(
    toRecurrenceOption(plannedExpense.recurrence, initialInterval)
  );
  const [customInterval, setCustomInterval] = useState(
    recurrenceOption === "monthly:custom" ? initialInterval : 2
  );

  const { recurrence, interval } = parseOption(recurrenceOption);
  const isCustom = recurrenceOption === "monthly:custom";
  const isRecurring = recurrence !== "once";
  const effectiveInterval = isCustom ? customInterval : (interval ?? 1);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          title="Editar planejamento"
          aria-label={`Editar ${plannedExpense.title}`}
        >
          <Pencil className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar planejamento</DialogTitle>
          <DialogDescription>
            Ajuste tipo, valor, data e recorrencia usados no forecast.
          </DialogDescription>
        </DialogHeader>
        <form action={updatePlannedExpense}>
          <input type="hidden" name="id" value={plannedExpense.id} />
          <input type="hidden" name="recurrence" value={recurrence} />
          <input
            type="hidden"
            name="recurrence_interval"
            value={effectiveInterval}
          />
          <FieldGroup className="gap-5">
            <Field>
              <FieldLabel htmlFor={`planned-title-${plannedExpense.id}`}>
                Titulo
              </FieldLabel>
              <Input
                id={`planned-title-${plannedExpense.id}`}
                name="title"
                defaultValue={plannedExpense.title}
                required
              />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field>
                <FieldLabel>Tipo</FieldLabel>
                <Select name="type" defaultValue={plannedExpense.type}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="income">Receita prevista</SelectItem>
                    <SelectItem value="expense">Despesa planejada</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel>Recorrencia</FieldLabel>
                <Select
                  value={recurrenceOption}
                  onValueChange={(v) =>
                    setRecurrenceOption(v as RecurrenceOption)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="once">Uma vez</SelectItem>
                    <SelectItem value="monthly:1">Mensal</SelectItem>
                    <SelectItem value="monthly:2">Bimestral</SelectItem>
                    <SelectItem value="monthly:3">Trimestral</SelectItem>
                    <SelectItem value="monthly:6">Semestral</SelectItem>
                    <SelectItem value="yearly">Anual</SelectItem>
                    <SelectItem value="monthly:custom">
                      Personalizado...
                    </SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>

            {isCustom ? (
              <Field>
                <FieldLabel htmlFor={`planned-custom-${plannedExpense.id}`}>
                  A cada quantos meses?
                </FieldLabel>
                <Input
                  id={`planned-custom-${plannedExpense.id}`}
                  type="number"
                  min="2"
                  max="60"
                  step="1"
                  value={customInterval}
                  onChange={(e) =>
                    setCustomInterval(
                      Math.max(2, parseInt(e.target.value, 10) || 2)
                    )
                  }
                />
              </Field>
            ) : null}

            <div className="grid gap-5 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor={`planned-amount-${plannedExpense.id}`}>
                  Valor
                </FieldLabel>
                <Input
                  id={`planned-amount-${plannedExpense.id}`}
                  name="amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  defaultValue={Number(plannedExpense.amount)}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor={`planned-date-${plannedExpense.id}`}>
                  Data prevista
                </FieldLabel>
                <DatePicker
                  id={`planned-date-${plannedExpense.id}`}
                  name="expected_date"
                  defaultValue={plannedExpense.expected_date}
                />
              </Field>
            </div>

            {isRecurring ? (
              <Field>
                <FieldLabel htmlFor={`planned-end-date-${plannedExpense.id}`}>
                  Fim da recorrencia
                </FieldLabel>
                <DatePicker
                  id={`planned-end-date-${plannedExpense.id}`}
                  name="recurrence_end_date"
                  defaultValue={plannedExpense.recurrence_end_date ?? ""}
                  placeholder="Sem data final"
                />
              </Field>
            ) : null}

            <Field>
              <FieldLabel htmlFor={`planned-description-${plannedExpense.id}`}>
                Descricao
              </FieldLabel>
              <Textarea
                id={`planned-description-${plannedExpense.id}`}
                name="description"
                rows={3}
                defaultValue={plannedExpense.description ?? ""}
              />
            </Field>
            <DialogFooter>
              <Button type="submit">Salvar alteracoes</Button>
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeletePlannedExpenseButton({
  plannedExpense,
}: {
  plannedExpense: PlannedExpense;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="destructive"
          size="icon-sm"
          title="Excluir planejamento"
          aria-label={`Excluir ${plannedExpense.title}`}
        >
          <Trash2 className="size-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir planejamento?</AlertDialogTitle>
          <AlertDialogDescription>
            &quot;{plannedExpense.title}&quot; sera removido do forecast.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <form action={deletePlannedExpense}>
            <input type="hidden" name="id" value={plannedExpense.id} />
            <AlertDialogAction type="submit" className="bg-destructive">
              Excluir
            </AlertDialogAction>
          </form>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function PlannedExpensesList({
  plannedExpenses,
}: {
  plannedExpenses: PlannedExpense[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Planejamentos cadastrados</CardTitle>
      </CardHeader>
      <CardContent>
        {plannedExpenses.length === 0 ? (
          <div className="flex min-h-44 items-center justify-center rounded-3xl border border-dashed border-border bg-muted/30 px-4 text-center text-sm text-muted-foreground">
            Nenhuma receita ou despesa planejada.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {plannedExpenses.map((plannedExpense) => {
              const interval = plannedExpense.recurrence_interval ?? 1;
              const isRecurring = plannedExpense.recurrence !== "once";

              return (
                <div
                  key={plannedExpense.id}
                  className="flex items-center gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="truncate font-medium">
                        {plannedExpense.title}
                      </div>
                      <span
                        className={cn(
                          "rounded-3xl px-2 py-0.5 text-xs font-medium",
                          plannedExpense.type === "income"
                            ? "bg-success/10 text-success"
                            : "bg-destructive/10 text-destructive"
                        )}
                      >
                        {typeLabel(plannedExpense.type)}
                      </span>
                      {isRecurring ? (
                        <span className="inline-flex items-center gap-1 rounded-3xl bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                          <Repeat2 className="size-3" />
                          {formatRecurrenceLabel(
                            plannedExpense.recurrence,
                            interval
                          )}
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      <span>{formatDate(plannedExpense.expected_date)}</span>
                      {plannedExpense.recurrence_end_date ? (
                        <span>
                          ate {formatDate(plannedExpense.recurrence_end_date)}
                        </span>
                      ) : null}
                      {plannedExpense.description ? (
                        <span className="truncate">
                          {plannedExpense.description}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <div
                      className={cn(
                        "text-sm font-semibold",
                        plannedExpense.type === "income"
                          ? "text-success"
                          : "text-destructive"
                      )}
                    >
                      {formatCurrency(plannedExpense.amount)}
                    </div>
                    <EditPlannedExpenseDialog plannedExpense={plannedExpense} />
                    <DeletePlannedExpenseButton
                      plannedExpense={plannedExpense}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
