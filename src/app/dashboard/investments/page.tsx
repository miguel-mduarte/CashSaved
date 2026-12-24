import { randomUUID } from "node:crypto";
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
import type { InvestmentSnapshot } from "@/lib/investment-metrics";

function loadMetrics(snapshot: InvestmentSnapshot) {
  try {
    return calculateInvestmentMetrics(snapshot);
  } catch {
    return null;
  }
}

type InvestmentsPageProps = {
  searchParams?: Promise<{
    status?: string;
  }>;
};

const statusMessages: Record<string, string> = {
  "portfolio-created": "Carteira criada com sucesso.",
  "operation-created": "Operação registrada com sucesso.",
  invalid:
    "Confira os valores, o tipo do ativo, a moeda BRL e a data até hoje.",
  insufficient:
    "A operação deixaria a posição negativa em algum momento do histórico.",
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

  const { data, error } = await supabase.rpc("investment_snapshot");
  const snapshot: InvestmentSnapshot = data;
  const metrics = error || !data ? null : loadMetrics(snapshot);
  if (!metrics)
    return (
      <div className="grid gap-4">
        <h1 className="text-2xl font-semibold">Investimentos</h1>
        <p role="alert">
          Não foi possível conferir o histórico completo em reais. As posições e
          os totais estão indisponíveis. Recarregue a página e, se o problema
          persistir, revise os registros.
        </p>
      </div>
    );
  const { transactions, assets, portfolios } = snapshot;
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
  }).format(new Date());
  const requestId = randomUUID();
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
            <OperationForm
              portfolios={portfolios}
              requestId={requestId}
              today={today}
              embedded
            />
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
