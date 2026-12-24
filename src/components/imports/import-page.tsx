"use client";
import { MAX_FILE_BYTES, MAX_ROWS } from "@/lib/imports/limits";
import { sumMoney } from "@/lib/money";

import { useMemo, useState, useTransition } from "react";
import { AlertCircle } from "lucide-react";
import { createCategoryFromSuggestion } from "@/actions/categories";
import { FileDropzone } from "@/components/imports/file-dropzone";
import {
  ImportReview,
  type ReviewRow,
} from "@/components/imports/import-review";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

function normalizeBank(name: string) {
  return name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[-_\s]/g, "");
}

function findBankAccount(accounts: Account[], bank: string | null) {
  if (!bank) return null;

  const key = normalizeBank(bank);
  const matches = accounts.filter(
    (a) => a.bank && normalizeBank(a.bank) === key,
  );
  return matches.length === 1 ? matches[0] : null;
}

export function ImportPage({
  categories: initialCategories,
  accounts: initialAccounts,
  cards,
  history,
}: ImportPageProps) {
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [accounts, setAccounts] = useState<Account[]>(initialAccounts);
  const [rows, setRows] = useState<ReviewRow[] | null>(null);
  const [bank, setBank] = useState<string | null>(null);
  const [defaultSource, setDefaultSource] = useState("");
  const [bankAccountMatch, setBankAccountMatch] = useState<
    "found" | "not-found" | null
  >(null);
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
        [...current, created].sort((a, b) => a.name.localeCompare(b.name)),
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
          : current,
      );
    });
  }

  async function handleFile(file: File) {
    setError(null);

    if (file.size > MAX_FILE_BYTES) {
      setError("Arquivo acima de 8 MiB. Use um período menor.");
      return;
    }
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    let content: string;

    try {
      // PDF é binário: extraímos o texto no navegador antes de detectar o banco.
      content = isPdf ? await extractPdfText(file) : await file.text();
    } catch (cause) {
      if (cause instanceof RangeError) {
        setError(
          "PDF acima do limite de 100 páginas ou texto excessivo. Use um período menor.",
        );
        return;
      }
      setRows(null);
      setError(
        "Não foi possível ler este arquivo. Confira se ele não está protegido ou corrompido.",
      );
      return;
    }

    const result = parseStatement(file.name, content);

    if (!result.ok) {
      setRows(null);
      setError(result.error);
      return;
    }

    if (result.transactions.length > MAX_ROWS) {
      setError("O limite é de 5.000 movimentos por arquivo.");
      return;
    }
    setBank(result.bank);

    setDefaultSource("");
    const matchingAccount = findBankAccount(accounts, result.bank);
    if (matchingAccount) {
      setDefaultSource(`account:${matchingAccount.id}`);
      setBankAccountMatch("found");
    } else if (result.bank) {
      setBankAccountMatch("not-found");
    } else {
      setBankAccountMatch(null);
    }

    setRows(
      result.transactions.map((transaction, index) => ({
        key: `${index}-${transaction.externalId ?? transaction.date}-${
          transaction.amount
        }`,
        date: transaction.date,
        description: transaction.description,
        amount: transaction.amount,
        type: transaction.type,
        external_id: transaction.externalId ?? null,
        category_id: suggestCategoryId(
          transaction.description,
          transaction.type,
          categories,
          learning,
        ),
      })),
    );
  }

  function updateCategory(key: string, categoryId: string | null) {
    setRows((current) =>
      current
        ? current.map((row) =>
            row.key === key ? { ...row, category_id: categoryId } : row,
          )
        : current,
    );
  }

  function removeRow(key: string) {
    setRows((current) =>
      current ? current.filter((row) => row.key !== key) : current,
    );
  }

  function handleAccountCreated(account: Account) {
    setAccounts((prev) =>
      [...prev, account].sort((a, b) => a.name.localeCompare(b.name)),
    );
    setDefaultSource(`account:${account.id}`);
    setBankAccountMatch(null);
    setBankAccountMatch("found");
  }

  function handleCategoryCreated(category: Category, rowKey: string) {
    const target = normalizeText(category.name);

    setCategories((current) =>
      [...current, category].sort((a, b) => a.name.localeCompare(b.name)),
    );

    setRows((current) =>
      current
        ? current.map((row) => {
            if (row.key === rowKey) return { ...row, category_id: category.id };
            if (row.category_id || row.type !== category.type) return row;
            const suggestion = suggestCategoryName(row.description, row.type);
            return suggestion && normalizeText(suggestion) === target
              ? { ...row, category_id: category.id }
              : row;
          })
        : current,
    );
  }

  function reset() {
    setRows(null);
    setBank(null);
    setBankAccountMatch(null);
    setDefaultSource("");
    setError(null);
  }

  if (rows) {
    const netBalance = sumMoney(
      rows.map((r) => (r.type === "income" ? r.amount : -r.amount)),
    );

    return (
      <ImportReview
        key={defaultSource}
        rows={rows}
        categories={categories}
        accounts={accounts}
        cards={cards}
        defaultSource={defaultSource}
        bank={bank}
        bankAccountMatch={bankAccountMatch}
        suggestedBalance={netBalance}
        isCreatingCategory={isCreatingCategory}
        onUpdateCategory={updateCategory}
        onCreateCategory={createCategory}
        onRemove={removeRow}
        onReset={reset}
        onAccountCreated={handleAccountCreated}
        onCategoryCreated={handleCategoryCreated}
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
          <div
            role="alert"
            className="flex items-start gap-2 rounded-3xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
