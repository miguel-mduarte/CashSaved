import { redirect } from "next/navigation";
import { ArrowLeftRight, Plus } from "lucide-react";
import { InvestmentOverview } from "@/components/investments/investment-overview";
import { OperationForm } from "@/components/investments/operation-form";
import { PortfolioForm } from "@/components/investments/portfolio-form";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/ui/form-dialog";
import { StatusBanner } from "@/components/ui/status-banner";
import { calculateInvestmentMetrics } from "@/lib/investment-metrics";
import { createClient } from "@/lib/supabase/server";
import type {
  Asset,
  InvestmentTransaction,
  Portfolio,
} from "@/types/investment";

type InvestmentsPageProps = {
  searchParams?: Promise<{
    status?: string;
  }>;
};

const statusMessages: Record<string, string> = {
  "portfolio-created": "Carteira criada com sucesso.",
  "operation-created": "Operação registrada com sucesso.",
  invalid: "Revise os campos e tente novamente.",
  insufficient: "Quantidade insuficiente para realizar esta venda.",
  error: "Não foi possível concluir a operação agora.",
};

export default async function InvestmentsPage({
  searchParams,
}: InvestmentsPageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [portfoliosResult, transactionsResult, assetsResult] =
    await Promise.all([
      supabase
        .from("portfolios")
        .select(
          "id, user_id, name, description, is_default, created_at, updated_at"
        )
        .eq("user_id", user.id)
        .order("created_at"),
      supabase
        .from("investment_transactions")
        .select(
          "id, user_id, portfolio_id, asset_id, type, quantity, price, fees, currency, transaction_date, notes, created_at, updated_at"
        )
        .eq("user_id", user.id)
        .order("transaction_date", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("assets")
        .select(
          "id, symbol, name, type, market, currency, metadata, created_at, updated_at"
        ),
    ]);

  const portfolios = (portfoliosResult.data ?? []) as Portfolio[];
  const transactions = (transactionsResult.data ??
    []) as InvestmentTransaction[];
  const assets = (assetsResult.data ?? []) as Asset[];
  const metrics = calculateInvestmentMetrics({
    transactions,
    assets,
    portfolios,
  });
  const statusMessage = params?.status
    ? statusMessages[params.status]
    : undefined;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Investimentos
          </h1>
          <p className="text-sm text-muted-foreground">
            Acompanhe carteiras, operações e posições atuais.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FormDialog
            title="Nova operação"
            description="Registre uma compra, venda ou dividendo."
            trigger={
              <Button disabled={portfolios.length === 0}>
                <ArrowLeftRight className="size-4" />
                Nova operação
              </Button>
            }
          >
            <OperationForm portfolios={portfolios} embedded />
          </FormDialog>
          <FormDialog
            title="Nova carteira"
            description="Crie uma carteira para agrupar suas operações."
            trigger={
              <Button variant="outline">
                <Plus className="size-4" />
                Nova carteira
              </Button>
            }
          >
            <PortfolioForm embedded />
          </FormDialog>
        </div>
      </div>

      <StatusBanner message={statusMessage} />

      <InvestmentOverview
        metrics={metrics}
        portfolios={portfolios}
        assets={assets}
        recentOperations={transactions.slice(0, 5)}
      />
    </div>
  );
}
