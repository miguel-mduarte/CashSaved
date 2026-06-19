"use client";

import { Plus, RotateCcw, Sparkles, Trash2, UploadCloud } from "lucide-react";
import { createImportedTransactions } from "@/actions/imports";
import { TransactionSourceSelect } from "@/components/transactions/transaction-source-select";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { normalizeText, suggestCategoryName } from "@/lib/imports/categorize";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { Account, CreditCard } from "@/types/account";
import { categoryTypeLabels, type Category } from "@/types/category";

export type ReviewRow = {
  key: string;
  date: string;
  description: string;
  amount: number;
  type: "income" | "expense";
  category_id: string | null;
};

type ImportReviewProps = {
  rows: ReviewRow[];
  categories: Category[];
  accounts: Account[];
  cards: CreditCard[];
  defaultSource: string;
  bank: string | null;
  isCreatingCategory: boolean;
  onUpdateCategory: (key: string, categoryId: string | null) => void;
  onCreateCategory: (name: string, type: "income" | "expense") => void;
  onRemove: (key: string) => void;
  onReset: () => void;
};

export function ImportReview({
  rows,
  categories,
  accounts,
  cards,
  defaultSource,
  bank,
  isCreatingCategory,
  onUpdateCategory,
  onCreateCategory,
  onRemove,
  onReset,
}: ImportReviewProps) {
  const incomeTotal = rows
    .filter((row) => row.type === "income")
    .reduce((total, row) => total + row.amount, 0);
  const expenseTotal = rows
    .filter((row) => row.type === "expense")
    .reduce((total, row) => total + row.amount, 0);
  const categorizedCount = rows.filter((row) => row.category_id).length;

  // Categorias sugeridas pelas regras que o usuário ainda não possui (por tipo).
  const existingByType = new Set(
    categories.map((category) => `${category.type}:${normalizeText(category.name)}`)
  );
  const suggestionMap = new Map<
    string,
    { name: string; type: "income" | "expense"; count: number }
  >();

  for (const row of rows) {
    if (row.category_id) {
      continue;
    }

    const name = suggestCategoryName(row.description, row.type);

    if (!name) {
      continue;
    }

    const key = `${row.type}:${normalizeText(name)}`;

    if (existingByType.has(key)) {
      continue;
    }

    const existing = suggestionMap.get(key);

    if (existing) {
      existing.count += 1;
    } else {
      suggestionMap.set(key, { name, type: row.type, count: 1 });
    }
  }

  const categorySuggestions = [...suggestionMap.values()].sort(
    (a, b) => b.count - a.count
  );

  const payload = JSON.stringify(
    rows.map((row) => ({
      date: row.date,
      description: row.description,
      amount: row.amount,
      type: row.type,
      category_id: row.category_id,
    }))
  );

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle>Revisar importação</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            {rows.length === 0
              ? "Nenhuma transação selecionada."
              : `Importaremos ${rows.length} transação(ões)${
                  bank ? ` · ${bank}` : ""
                }.`}
          </p>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={onReset}>
          <RotateCcw className="size-4" />
          Outro arquivo
        </Button>
      </CardHeader>
      <CardContent>
        <form action={createImportedTransactions} className="flex flex-col gap-5">
          <input type="hidden" name="transactions" value={payload} />

          <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
            <Field>
              <FieldLabel>Conta ou cartão de destino</FieldLabel>
              <TransactionSourceSelect
                accounts={accounts}
                cards={cards}
                defaultValue={defaultSource}
              />
            </Field>
            <div className="flex flex-wrap gap-4 text-sm">
              <div>
                <div className="text-xs text-muted-foreground">Receitas</div>
                <div className="font-semibold text-success">
                  {formatCurrency(incomeTotal)}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Despesas</div>
                <div className="font-semibold text-destructive">
                  {formatCurrency(expenseTotal)}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">
                  Categorizadas
                </div>
                <div className="font-semibold">
                  {categorizedCount}/{rows.length}
                </div>
              </div>
            </div>
          </div>

          {categorySuggestions.length > 0 ? (
            <div className="rounded-3xl border border-border bg-muted/30 px-4 py-3">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Sparkles className="size-4 text-primary" />
                Sugestões de novas categorias
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Crie categorias para classificar transações reconhecidas
                automaticamente.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {categorySuggestions.map((suggestion) => (
                  <Button
                    key={`${suggestion.type}:${suggestion.name}`}
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isCreatingCategory}
                    onClick={() =>
                      onCreateCategory(suggestion.name, suggestion.type)
                    }
                  >
                    <Plus className="size-4" />
                    {suggestion.name}
                    <span className="text-muted-foreground">
                      {categoryTypeLabels[suggestion.type]} · {suggestion.count}
                    </span>
                  </Button>
                ))}
              </div>
            </div>
          ) : null}

          {rows.length === 0 ? (
            <div className="flex min-h-32 items-center justify-center rounded-3xl border border-dashed border-border bg-muted/30 px-4 text-center text-sm text-muted-foreground">
              Todas as transações foram removidas.
            </div>
          ) : (
            <div className="max-h-[28rem] divide-y divide-border overflow-y-auto rounded-3xl border border-border">
              {rows.map((row) => {
                const isIncome = row.type === "income";

                return (
                  <div
                    key={row.key}
                    className="flex flex-wrap items-center gap-3 px-4 py-3"
                  >
                    <div className="w-20 shrink-0 text-xs text-muted-foreground">
                      {formatDate(row.date)}
                    </div>
                    <div className="min-w-0 flex-1 truncate text-sm font-medium">
                      {row.description}
                    </div>
                    <div className="w-40 shrink-0">
                      <Select
                        value={row.category_id ?? "none"}
                        onValueChange={(value) =>
                          onUpdateCategory(
                            row.key,
                            value === "none" ? null : value
                          )
                        }
                      >
                        <SelectTrigger className="h-9">
                          <SelectValue placeholder="Sem categoria" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Sem categoria</SelectItem>
                          {categories
                            .filter((category) => category.type === row.type)
                            .map((category) => (
                              <SelectItem key={category.id} value={category.id}>
                                {category.name}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div
                      className={cn(
                        "w-28 shrink-0 text-right text-sm font-semibold",
                        isIncome ? "text-success" : "text-destructive"
                      )}
                    >
                      {isIncome ? "+" : "-"}
                      {formatCurrency(row.amount)}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remover transação"
                      aria-label={`Remover ${row.description}`}
                      onClick={() => onRemove(row.key)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}

          <Button
            type="submit"
            className="w-full sm:w-fit"
            disabled={rows.length === 0}
          >
            <UploadCloud className="size-4" />
            Importar {rows.length} transação(ões)
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
