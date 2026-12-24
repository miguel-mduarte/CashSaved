import { readCash, CashUnavailable } from "@/lib/cash-read";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ImportPage } from "@/components/imports/import-page";
import { StatusBanner } from "@/components/ui/status-banner";
import { createClient } from "@/lib/supabase/server";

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

  const data = await readCash(supabase);
  if (!data) return <CashUnavailable />;
  const { categories, accounts, cards } = data;
  const history = data.transactions
    .filter((t) => t.category_id)
    .slice(0, 1000)
    .map((t) => ({ title: t.title, category_id: t.category_id! }));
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
