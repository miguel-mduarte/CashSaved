import { readCash, CashUnavailable } from "@/lib/cash-read";
import { isCivilDate } from "@/lib/civil-date";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus, Tags, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { NewTransactionDialog } from "@/components/transactions/new-transaction-dialog";
import { TransactionList } from "@/components/transactions/transaction-list";
import { Button } from "@/components/ui/button";
import { StatusBanner } from "@/components/ui/status-banner";
import {
  type TransactionFilterType,
  transactionFilterTypes,
} from "@/types/transaction";

type TransactionsPageProps = {
  searchParams?: Promise<{
    page?: string;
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

  const data = await readCash(supabase);
  if (!data) return <CashUnavailable />;
  if (
    (params?.from && !isCivilDate(from)) ||
    (params?.to && !isCivilDate(to)) ||
    (to && from && from > to)
  )
    return (
      <Link href="/dashboard/transactions">
        Período inválido. Limpar filtros
      </Link>
    );
  const { categories, accounts, cards } = data;
  const ids = categoryFilter.split(",").filter(Boolean);
  const matches = data.transactions.filter(
    (t) =>
      (selectedType === "all" || selectedType === t.type) &&
      (!from || t.transaction_date >= from) &&
      (!to || t.transaction_date <= to) &&
      (!ids.length || ids.includes(t.category_id ?? ""))
  );
  const pages = Math.max(1, Math.ceil(matches.length / 100));
  const page = Math.min(
    pages,
    Math.max(1, Math.floor(Number(params?.page) || 1))
  );
  const transactions = matches.slice((page - 1) * 100, page * 100);
  const href = (n: number) =>
    "/dashboard/transactions?" +
    new URLSearchParams({
      type: selectedType,
      category: categoryFilter,
      from,
      to,
      page: String(n),
    });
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

      {pages > 1 && (
        <nav aria-label="Páginas de transações" className="flex gap-4">
          {page > 1 && <Link href={href(page - 1)}>Anterior</Link>} Página{" "}
          {page} de {pages} · {matches.length} registros
          {page < pages && <Link href={href(page + 1)}>Próxima</Link>}
        </nav>
      )}
      <TransactionList
        key={[page, categoryFilter, selectedType, from, to].join(":")}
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
