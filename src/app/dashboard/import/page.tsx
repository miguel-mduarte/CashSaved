import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ImportPage,
  type CategoryHistoryItem,
} from "@/components/imports/import-page";
import { StatusBanner } from "@/components/ui/status-banner";
import { createClient } from "@/lib/supabase/server";
import type { Account, CreditCard } from "@/types/account";
import type { Category } from "@/types/category";

type ImportRoutePageProps = {
  searchParams?: Promise<{
    attempt?: string;
    status?: string;
    count?: string;
    skipped?: string;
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
          "id, user_id, name, bank, type, initial_balance, color, created_at, updated_at",
        )
        .eq("user_id", user.id)
        .order("name"),
      supabase
        .from("credit_cards")
        .select(
          "id, user_id, account_id, name, bank, brand, credit_limit, used_amount, closing_day, due_day, color, created_at, updated_at",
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

  const attempt = params?.attempt;
  const receipt =
    attempt && /^[0-9a-f-]{36}$/.test(attempt)
      ? await supabase
          .from("import_receipts")
          .select("saved")
          .eq("user_id", user.id)
          .eq("request_id", attempt)
          .maybeSingle()
      : null;
  const importedCount = Number(params?.count);
  const skippedCount = Number(params?.skipped ?? 0);
  const success =
    params?.status === "created" && Number.isFinite(importedCount);
  const allDuplicates = params?.status === "duplicates";

  const statusMessages: Record<string, string> = {
    stale:
      "A revisão expirou ou há decisões conflitantes. Confira os lançamentos e revise o extrato novamente.",
    invalid: "Revise os dados da importação e tente novamente.",
    error: "Não foi possível concluir a importação agora. Tente novamente.",
  };
  const errorMessage =
    params?.status && !success && !allDuplicates
      ? statusMessages[params.status]
      : undefined;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Importar extratos
        </h1>
        <p className="text-sm text-muted-foreground">
          Envie um extrato em OFX, CSV ou PDF e cadastre suas transações
          automaticamente.
        </p>
      </div>

      {receipt && (
        <StatusBanner
          variant={receipt.data ? "success" : "muted"}
          message={
            receipt.data
              ? `Confirmação encontrada. Lançamentos gravados: ${receipt.data.saved}.`
              : "Confirmação ainda não localizada. Confira o histórico antes de reenviar."
          }
        />
      )}
      {success ? (
        <StatusBanner variant="success">
          {importedCount === 1
            ? "1 transação importada"
            : `${importedCount} transações importadas`}{" "}
          com sucesso.
          {skippedCount > 0
            ? skippedCount === 1
              ? " 1 foi ignorada."
              : ` ${skippedCount} foram ignoradas.`
            : ""}{" "}
          <Link href="/dashboard/transactions" className="underline">
            Ver transações
          </Link>
          .
        </StatusBanner>
      ) : null}

      {allDuplicates ? (
        <StatusBanner variant="success">
          Nenhum lançamento novo. Linhas ignoradas: {skippedCount}.
        </StatusBanner>
      ) : null}

      <StatusBanner message={errorMessage} />

      <ImportPage
        categories={categories}
        accounts={accounts}
        cards={cards}
        history={history}
      />
    </div>
  );
}
