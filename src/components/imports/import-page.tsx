"use client";

import { useMemo, useState, useTransition } from "react";
import { AlertCircle } from "lucide-react";
import { createCategoryFromSuggestion } from "@/actions/categories";
import { FileDropzone } from "@/components/imports/file-dropzone";
import {
  ImportReview,
  type ReviewRow,
} from "@/components/imports/import-review";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  buildCategoryLearning,
  normalizeText,
  suggestCategoryId,
  suggestCategoryName,
} from "@/lib/imports/categorize";
import { parseStatement } from "@/lib/imports/detect-bank";
import { extractPdfText } from "@/lib/imports/parse-pdf";
import type { Account, CreditCard } from "@/types/account";
import type { Category } from "@/types/category";

export type CategoryHistoryItem = {
  title: string;
  category_id: string | null;
};

type ImportPageProps = {
  categories: Category[];
  accounts: Account[];
  cards: CreditCard[];
  history: CategoryHistoryItem[];
};

function defaultSourceValue(accounts: Account[], cards: CreditCard[]) {
  if (accounts.length > 0) {
    return `account:${accounts[0].id}`;
  }

  if (cards.length > 0) {
    return `card:${cards[0].id}`;
  }

  return "none";
}

export function ImportPage({
  categories: initialCategories,
  accounts,
  cards,
  history,
}: ImportPageProps) {
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [rows, setRows] = useState<ReviewRow[] | null>(null);
  const [bank, setBank] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCreatingCategory, startCreateCategory] = useTransition();

  const learning = useMemo(() => buildCategoryLearning(history), [history]);

  function createCategory(name: string, type: "income" | "expense") {
    startCreateCategory(async () => {
      const result = await createCategoryFromSuggestion(name, type);

      if (!result.ok) {
        return;
      }

      const created = result.category;
      const target = normalizeText(created.name);

      setCategories((current) =>
        [...current, created].sort((a, b) => a.name.localeCompare(b.name))
      );
      // Aplica a nova categoria às linhas do mesmo tipo que a sugeriram.
      setRows((current) =>
        current
          ? current.map((row) => {
              if (row.category_id || row.type !== created.type) {
                return row;
              }

              const suggestion = suggestCategoryName(row.description, row.type);

              return suggestion && normalizeText(suggestion) === target
                ? { ...row, category_id: created.id }
                : row;
            })
          : current
      );
    });
  }

  async function handleFile(file: File) {
    setError(null);

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    let content: string;

    try {
      // PDF é binário: extraímos o texto no navegador antes de detectar o banco.
      content = isPdf ? await extractPdfText(file) : await file.text();
    } catch (cause) {
      console.error("Failed to read statement file", cause);
      setRows(null);
      setError("Não foi possível ler este arquivo. Confira se ele não está protegido ou corrompido.");
      return;
    }

    const result = parseStatement(file.name, content);

    if (!result.ok) {
      setRows(null);
      setError(result.error);
      return;
    }

    setBank(result.bank);
    setRows(
      result.transactions.map((transaction, index) => ({
        key: `${index}-${transaction.externalId ?? transaction.date}-${
          transaction.amount
        }`,
        date: transaction.date,
        description: transaction.description,
        amount: transaction.amount,
        type: transaction.type,
        category_id: suggestCategoryId(
          transaction.description,
          transaction.type,
          categories,
          learning
        ),
      }))
    );
  }

  function updateCategory(key: string, categoryId: string | null) {
    setRows((current) =>
      current
        ? current.map((row) =>
            row.key === key ? { ...row, category_id: categoryId } : row
          )
        : current
    );
  }

  function removeRow(key: string) {
    setRows((current) =>
      current ? current.filter((row) => row.key !== key) : current
    );
  }

  function reset() {
    setRows(null);
    setBank(null);
    setError(null);
  }

  if (rows) {
    return (
      <ImportReview
        rows={rows}
        categories={categories}
        accounts={accounts}
        cards={cards}
        defaultSource={defaultSourceValue(accounts, cards)}
        bank={bank}
        isCreatingCategory={isCreatingCategory}
        onUpdateCategory={updateCategory}
        onCreateCategory={createCategory}
        onRemove={removeRow}
        onReset={reset}
      />
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Enviar extrato</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <FileDropzone onFile={handleFile} />
        {error ? (
          <div className="flex items-start gap-2 rounded-3xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
