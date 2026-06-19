import { CalendarPlus } from "lucide-react";
import { createPlannedExpense } from "@/actions/forecast";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

export function PlannedExpenseForm() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Novo planejamento</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={createPlannedExpense}>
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
                <Select name="recurrence" defaultValue="once">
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
                <FieldLabel htmlFor="planned-amount">Valor</FieldLabel>
                <Input
                  id="planned-amount"
                  name="amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                />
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
      </CardContent>
    </Card>
  );
}
