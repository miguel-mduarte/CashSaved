import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ImportPage,
  type CategoryHistoryItem,
} from "@/components/imports/import-page";
import { createClient } from "@/lib/supabase/server";
import type { Account, CreditCard } from "@/types/account";
import type { Category } from "@/types/category";

type ImportRoutePageProps = {
  searchParams?: Promise<{
    status?: string;
    count?: string;
  }>;
};

export default async function ImportRoutePage({
  searchParams,
}: ImportRoutePageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [categoriesResult, accountsResult, cardsResult, historyResult] =
    await Promise.all([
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
      // Histórico já categorizado para aprender categorias automaticamente.
      supabase
        .from("transactions")
        .select("title, category_id")
        .eq("user_id", user.id)
        .not("category_id", "is", null)
        .order("transaction_date", { ascending: false })
        .limit(1000),
    ]);

  const categories = (categoriesResult.data ?? []) as Category[];
  const accounts = (accountsResult.data ?? []) as Account[];
  const cards = (cardsResult.data ?? []) as CreditCard[];
  const history = (historyResult.data ?? []) as CategoryHistoryItem[];

  const importedCount = Number(params?.count);
  const success =
    params?.status === "created" && Number.isFinite(importedCount);

  const statusMessages: Record<string, string> = {
    invalid: "Revise os dados da importação e tente novamente.",
    error: "Não foi possível concluir a importação agora.",
  };
  const errorMessage =
    params?.status && !success ? statusMessages[params.status] : undefined;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Importar extratos
        </h1>
        <p className="text-sm text-muted-foreground">
          Envie um extrato em OFX ou CSV e cadastre suas transações
          automaticamente.
        </p>
      </div>

      {success ? (
        <div className="rounded-3xl border border-success/40 bg-success/5 px-4 py-3 text-sm text-success">
          {importedCount} transação(ões) importada(s) com sucesso.{" "}
          <Link href="/dashboard/transactions" className="underline">
            Ver transações
          </Link>
          .
        </div>
      ) : null}

      {errorMessage ? (
        <div className="rounded-3xl border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          {errorMessage}
        </div>
      ) : null}

      <ImportPage
        categories={categories}
        accounts={accounts}
        cards={cards}
        history={history}
      />
    </div>
  );
}
