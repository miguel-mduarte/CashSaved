"use client";

import { useState, useTransition } from "react";
import { Plus, TrendingDown, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { createTransaction, createTransactionAction } from "@/actions/transactions";
import { TransactionCategorySelect } from "@/components/transactions/transaction-category-select";
import { TransactionSourceSelect } from "@/components/transactions/transaction-source-select";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { Account, CreditCard } from "@/types/account";
import type { Category } from "@/types/category";

function today() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function TypeOption({
  value,
  label,
  icon,
  accent,
}: {
  value: string;
  label: string;
  icon: React.ReactNode;
  accent: "success" | "destructive";
}) {
  return (
    <label className="group relative">
      <RadioGroupItem
        className="peer sr-only"
        value={value}
      />
      <span
        className={cn(
          "flex h-10 items-center justify-center gap-2 rounded-3xl border border-border bg-background px-3 text-sm font-medium transition-colors",
          "peer-data-[state=checked]:border-transparent peer-data-[state=checked]:ring-2 peer-data-[state=checked]:ring-ring/20",
          accent === "success" &&
            "peer-data-[state=checked]:bg-success/10 peer-data-[state=checked]:text-success",
          accent === "destructive" &&
            "peer-data-[state=checked]:bg-destructive/10 peer-data-[state=checked]:text-destructive"
        )}
      >
        {icon}
        {label}
      </span>
    </label>
  );
}

export function TransactionForm({
  categories,
  accounts,
  cards,
  embedded = false,
  onSuccess,
}: {
  categories: Category[];
  accounts: Account[];
  cards: CreditCard[];
  embedded?: boolean;
  // Quando fornecido: fecha o dialog imediatamente e persiste em background.
  onSuccess?: () => void;
}) {
  const [type, setType] = useState<"income" | "expense">("income");
  const [, startTransition] = useTransition();
  const visibleCategories = categories.filter(
    (category) => category.type === type
  );

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (!onSuccess) return;
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    onSuccess();
    startTransition(async () => {
      const result = await createTransactionAction(formData);
      if (!result.ok) toast.error("Não foi possível criar a transação.");
    });
  }

  const formContent = (
    <form
      action={onSuccess ? undefined : createTransaction}
      onSubmit={onSuccess ? handleSubmit : undefined}
    >
          <FieldGroup className="gap-5">
            <RadioGroup
              name="type"
              value={type}
              onValueChange={(value) =>
                setType(value as "income" | "expense")
              }
              className="grid gap-2 sm:grid-cols-2"
            >
              <TypeOption
                value="income"
                label="Receita"
                icon={<TrendingUp className="size-4" />}
                accent="success"
              />
              <TypeOption
                value="expense"
                label="Despesa"
                icon={<TrendingDown className="size-4" />}
                accent="destructive"
              />
            </RadioGroup>

            <Field>
              <FieldLabel>Categoria</FieldLabel>
              <TransactionCategorySelect
                key={type}
                categories={visibleCategories}
              />
            </Field>

            <Field>
              <FieldLabel>Conta ou cartão</FieldLabel>
              <TransactionSourceSelect accounts={accounts} cards={cards} />
            </Field>

            <Field>
              <FieldLabel htmlFor="title">Título</FieldLabel>
              <Input
                id="title"
                name="title"
                placeholder="Ex: Salário, aluguel, supermercado"
                required
              />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="amount">Valor</FieldLabel>
                <CurrencyInput id="amount" name="amount" />
              </Field>

              <Field>
                <FieldLabel htmlFor="transaction_date">Data</FieldLabel>
                <DatePicker
                  id="transaction_date"
                  name="transaction_date"
                  defaultValue={today()}
                />
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="description">Descrição</FieldLabel>
              <Textarea
                id="description"
                name="description"
                rows={3}
                placeholder="Detalhes opcionais"
              />
            </Field>

            <Button type="submit" className="w-full sm:w-fit">
              <Plus className="size-4" />
              Adicionar transação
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
        <CardTitle>Nova transação</CardTitle>
      </CardHeader>
      <CardContent>{formContent}</CardContent>
    </Card>
  );
}
