import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus, Tags, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { NewTransactionDialog } from "@/components/transactions/new-transaction-dialog";
import { TransactionList } from "@/components/transactions/transaction-list";
import { Button } from "@/components/ui/button";
import { StatusBanner } from "@/components/ui/status-banner";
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
    category?: string;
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

const statusMessages: Record<string, string> = {
  created: "Transação adicionada com sucesso.",
  updated: "Transação atualizada com sucesso.",
  deleted: "Transação excluída com sucesso.",
  "bulk-deleted": "Transações excluídas com sucesso.",
  invalid: "Revise os campos e tente novamente.",
  "not-found": "Transação não encontrada.",
  error: "Não foi possível concluir a operação agora.",
};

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
  const categoryFilter =
    params?.category && params.category !== "all" ? params.category : "";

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

  if (categoryFilter) {
    const categoryIds = categoryFilter.split(",").filter(Boolean);
    if (categoryIds.length === 1) {
      query = query.eq("category_id", categoryIds[0]);
    } else if (categoryIds.length > 1) {
      query = query.in("category_id", categoryIds);
    }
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
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Transações</h1>
          <p className="text-sm text-muted-foreground">
            Registre receitas e despesas do seu fluxo financeiro.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex w-full gap-2 sm:w-auto">
            <NewTransactionDialog
              categories={categories}
              accounts={accounts}
              cards={cards}
              trigger={
                <Button className="flex-[2] sm:flex-none">
                  <Plus className="size-4" />
                  Nova transação
                </Button>
              }
            />
            <Button asChild variant="outline" className="flex-[1] sm:flex-none">
              <Link href="/dashboard/import">
                <Upload className="size-4" />
                Importar
              </Link>
            </Button>
          </div>
          <Button asChild variant="outline" className="w-full sm:w-auto">
            <Link href="/dashboard/categories">
              <Tags className="size-4" />
              Categorias
            </Link>
          </Button>
        </div>
      </div>

      <StatusBanner
        message={params?.status ? statusMessages[params.status] : undefined}
      />

      <TransactionList
        transactions={transactions}
        categories={categories}
        accounts={accounts}
        cards={cards}
        filterType={selectedType}
        from={from}
        to={to}
        category={categoryFilter}
      />
    </div>
  );
}
