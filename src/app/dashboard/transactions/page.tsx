import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TransactionFilters } from "@/components/transactions/transaction-filters";
import { TransactionForm } from "@/components/transactions/transaction-form";
import { TransactionList } from "@/components/transactions/transaction-list";
import {
  type Transaction,
  type TransactionFilterType,
  transactionFilterTypes,
} from "@/types/transaction";
import type { Account, CreditCard } from "@/types/account";
import type { Category } from "@/types/category";

type TransactionsPageProps = {
  searchParams?: Promise<{
    status?: string;
    type?: string;
    from?: string;
    to?: string;
  }>;
};

function isTransactionFilterType(
  value: string | undefined
): value is TransactionFilterType {
  return transactionFilterTypes.includes(value as TransactionFilterType);
}

function normalizeDateFilter(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return "";
  }

  return value;
}

function StatusMessage({ status }: { status?: string }) {
  if (!status) {
    return null;
  }

  const messages: Record<string, string> = {
    created: "Transação adicionada com sucesso.",
    updated: "Transação atualizada com sucesso.",
    deleted: "Transação excluída com sucesso.",
    invalid: "Revise os campos e tente novamente.",
    "not-found": "Transação não encontrada.",
    error: "Não foi possível concluir a operação agora.",
  };

  const message = messages[status];

  if (!message) {
    return null;
  }

  return (
    <div className="rounded-3xl border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
      {message}
    </div>
  );
}

export default async function TransactionsPage({
  searchParams,
}: TransactionsPageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const selectedType = isTransactionFilterType(params?.type)
    ? params.type
    : "all";
  const from = normalizeDateFilter(params?.from);
  const to = normalizeDateFilter(params?.to);

  let query = supabase
    .from("transactions")
    .select(
      "id, user_id, category_id, account_id, credit_card_id, title, description, amount, type, transaction_date, created_at, updated_at"
    )
    .eq("user_id", user.id);

  if (selectedType !== "all") {
    query = query.eq("type", selectedType);
  }

  if (from) {
    query = query.gte("transaction_date", from);
  }

  if (to) {
    query = query.lte("transaction_date", to);
  }

  const [transactionsResult, categoriesResult, accountsResult, cardsResult] =
    await Promise.all([
      query
        .order("transaction_date", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("categories")
        .select("id, user_id, name, color, type, created_at, updated_at")
        .eq("user_id", user.id)
        .order("name"),
      supabase
        .from("accounts")
        .select(
          "id, user_id, name, bank, type, initial_balance, color, created_at, updated_at"
        )
        .eq("user_id", user.id)
        .order("name"),
      supabase
        .from("credit_cards")
        .select(
          "id, user_id, account_id, name, bank, brand, credit_limit, used_amount, closing_day, due_day, color, created_at, updated_at"
        )
        .eq("user_id", user.id)
        .order("name"),
    ]);

  const transactions = (transactionsResult.data ?? []) as Transaction[];
  const categories = (categoriesResult.data ?? []) as Category[];
  const accounts = (accountsResult.data ?? []) as Account[];
  const cards = (cardsResult.data ?? []) as CreditCard[];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Transações</h1>
        <p className="text-sm text-muted-foreground">
          Registre receitas e despesas do seu fluxo financeiro.
        </p>
      </div>

      <StatusMessage status={params?.status} />
      <TransactionFilters type={selectedType} from={from} to={to} />

      <div className="grid gap-6 xl:grid-cols-[minmax(320px,420px)_1fr]">
        <TransactionForm
          categories={categories}
          accounts={accounts}
          cards={cards}
        />
        <TransactionList
          transactions={transactions}
          categories={categories}
          accounts={accounts}
          cards={cards}
        />
      </div>
    </div>
  );
}
