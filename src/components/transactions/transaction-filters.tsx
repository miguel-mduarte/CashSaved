"use client";

import { useState } from "react";
import Link from "next/link";
import { Filter, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/category";
import type { TransactionFilterType } from "@/types/transaction";

type TransactionFiltersProps = {
  type: TransactionFilterType;
  from: string;
  to: string;
  category: string;
  categories: Category[];
};

export function TransactionFilters({
  type,
  from,
  to,
  category,
  categories,
}: TransactionFiltersProps) {
  const [localType, setLocalType] = useState<TransactionFilterType>(type);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    category ? category.split(",").filter(Boolean) : []
  );

  function handleTypeChange(value: string) {
    setLocalType(value as TransactionFilterType);
    setSelectedCategories([]);
  }

  function toggleCategory(id: string) {
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  const filteredCategories =
    localType === "all"
      ? categories
      : categories.filter((c) => c.type === localType);

  return (
    <form method="get" className="flex flex-col gap-4">
      <Field>
        <FieldLabel htmlFor="type">Tipo</FieldLabel>
        <Select name="type" value={localType} onValueChange={handleTypeChange}>
          <SelectTrigger id="type">
            <SelectValue placeholder="Tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="income">Receitas</SelectItem>
            <SelectItem value="expense">Despesas</SelectItem>
          </SelectContent>
        </Select>
      </Field>

      {filteredCategories.length > 0 ? (
        <Field>
          <FieldLabel>Categorias</FieldLabel>
          <div
            className={cn(
              "flex flex-col gap-0.5 rounded-xl border border-border p-2",
              filteredCategories.length > 5 && "max-h-36 overflow-y-auto"
            )}
          >
            {filteredCategories.map((cat) => {
              const selected = selectedCategories.includes(cat.id);
              const checkboxId = `filter-cat-${cat.id}`;
              return (
                <label
                  key={cat.id}
                  htmlFor={checkboxId}
                  className={cn(
                    "flex cursor-pointer select-none items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors",
                    selected ? "bg-primary/10 text-primary" : "hover:bg-muted"
                  )}
                >
                  <Checkbox
                    id={checkboxId}
                    checked={selected}
                    onCheckedChange={() => toggleCategory(cat.id)}
                  />
                  <span
                    className="size-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor: cat.color ?? "var(--muted-foreground)",
                    }}
                  />
                  {cat.name}
                </label>
              );
            })}
          </div>
          <input
            type="hidden"
            name="category"
            value={selectedCategories.join(",")}
          />
        </Field>
      ) : null}

      <Field>
        <FieldLabel htmlFor="from">De</FieldLabel>
        <DatePicker
          id="from"
          name="from"
          defaultValue={from}
          placeholder="Data inicial"
        />
      </Field>

      <Field>
        <FieldLabel htmlFor="to">Até</FieldLabel>
        <DatePicker
          id="to"
          name="to"
          defaultValue={to}
          placeholder="Data final"
        />
      </Field>

      <div className="flex gap-2">
        <Button type="submit" className="flex-1">
          <Filter className="size-4" />
          Filtrar
        </Button>
        <Button asChild variant="outline">
          <Link href="/dashboard/transactions" replace>
            <RotateCcw className="size-4" />
            Limpar
          </Link>
        </Button>
      </div>
    </form>
  );
}
