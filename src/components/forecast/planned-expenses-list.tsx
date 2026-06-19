"use client";

import { Pencil, Repeat2, Trash2 } from "lucide-react";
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
import type { PlannedExpense } from "@/types/forecast";

function typeLabel(type: PlannedExpense["type"]) {
  return type === "income" ? "Receita" : "Despesa";
}

function recurrenceLabel(recurrence: PlannedExpense["recurrence"]) {
  return recurrence === "monthly" ? "Mensal" : "Uma vez";
}

function EditPlannedExpenseDialog({
  plannedExpense,
}: {
  plannedExpense: PlannedExpense;
}) {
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
                  name="recurrence"
                  defaultValue={plannedExpense.recurrence}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="once">Uma vez</SelectItem>
                    <SelectItem value="monthly">Mensal</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>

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
            {plannedExpenses.map((plannedExpense) => (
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
                    {plannedExpense.recurrence === "monthly" ? (
                      <span className="inline-flex items-center gap-1 rounded-3xl bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                        <Repeat2 className="size-3" />
                        {recurrenceLabel(plannedExpense.recurrence)}
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-xs text-muted-foreground">
                    <span>{formatDate(plannedExpense.expected_date)}</span>
                    {plannedExpense.recurrence_end_date ? (
                      <span>ate {formatDate(plannedExpense.recurrence_end_date)}</span>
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
                  <DeletePlannedExpenseButton plannedExpense={plannedExpense} />
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
