"use client";

import { CalendarPlus } from "lucide-react";
import { useState } from "react";
import { createPlannedExpense } from "@/actions/forecast";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CurrencyInput } from "@/components/ui/currency-input";
import { DatePicker } from "@/components/ui/date-picker";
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
import { toDateValue } from "@/lib/financial-metrics";
import type { PlannedRecurrence } from "@/types/forecast";

type RecurrenceOption =
  | "once"
  | "monthly:1"
  | "monthly:2"
  | "monthly:3"
  | "monthly:6"
  | "yearly"
  | "monthly:custom";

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

export function PlannedExpenseForm({
  embedded = false,
}: {
  embedded?: boolean;
}) {
  const [recurrenceOption, setRecurrenceOption] =
    useState<RecurrenceOption>("once");
  const [customInterval, setCustomInterval] = useState(2);

  const { recurrence, interval } = parseOption(recurrenceOption);
  const isCustom = recurrenceOption === "monthly:custom";
  const isRecurring = recurrence !== "once";
  const effectiveInterval = isCustom ? customInterval : (interval ?? 1);

  const formContent = (
    <form action={createPlannedExpense}>
          <input type="hidden" name="recurrence" value={recurrence} />
          <input
            type="hidden"
            name="recurrence_interval"
            value={effectiveInterval}
          />
          <FieldGroup className="gap-5">
            <Field>
              <FieldLabel htmlFor="planned-title">Titulo</FieldLabel>
              <Input
                id="planned-title"
                name="title"
                placeholder="Ex: Salario, aluguel, viagem"
                required
              />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field>
                <FieldLabel>Tipo</FieldLabel>
                <Select name="type" defaultValue="expense">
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
                <FieldLabel htmlFor="planned-custom-interval">
                  A cada quantos meses?
                </FieldLabel>
                <Input
                  id="planned-custom-interval"
                  type="number"
                  min="2"
                  max="60"
                  step="1"
                  value={customInterval}
                  onChange={(e) =>
                    setCustomInterval(Math.max(2, parseInt(e.target.value, 10) || 2))
                  }
                />
              </Field>
            ) : null}

            <div className="grid gap-5 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="planned-amount">Valor</FieldLabel>
                <CurrencyInput id="planned-amount" name="amount" />
              </Field>
              <Field>
                <FieldLabel htmlFor="planned-date">Data prevista</FieldLabel>
                <DatePicker
                  id="planned-date"
                  name="expected_date"
                  defaultValue={toDateValue(new Date())}
                />
              </Field>
            </div>

            {isRecurring ? (
              <Field>
                <FieldLabel htmlFor="planned-end-date">
                  Fim da recorrencia
                </FieldLabel>
                <DatePicker
                  id="planned-end-date"
                  name="recurrence_end_date"
                  placeholder="Sem data final"
                />
              </Field>
            ) : null}

            <Field>
              <FieldLabel htmlFor="planned-description">Descricao</FieldLabel>
              <Textarea
                id="planned-description"
                name="description"
                rows={3}
                placeholder="Detalhes opcionais"
              />
            </Field>

            <Button type="submit" className="w-full sm:w-fit">
              <CalendarPlus className="size-4" />
              Adicionar planejamento
            </Button>
          </FieldGroup>
        </form>
  );

  if (embedded) {
    return formContent;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Novo planejamento</CardTitle>
      </CardHeader>
      <CardContent>{formContent}</CardContent>
    </Card>
  );
}
