import { Coins, HandCoins, Layers3 } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/formatters";
import type {
  HoldingView,
  InvestmentMetrics,
} from "@/lib/investment-metrics";
import type {
  Asset,
  InvestmentTransaction,
  Portfolio,
} from "@/types/investment";

type InvestmentOverviewProps = {
  metrics: InvestmentMetrics;
  portfolios: Portfolio[];
  assets: Asset[];
  recentOperations: InvestmentTransaction[];
};

function MetricCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-sm text-muted-foreground">{title}</CardTitle>
        <div className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
          {icon}
        </div>
      </CardHeader>
      <CardContent>
        <span className="text-2xl font-semibold">{value}</span>
      </CardContent>
    </Card>
  );
}

function HoldingsList({ holdings }: { holdings: HoldingView[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Posições atuais</CardTitle>
      </CardHeader>
      <CardContent>
        {holdings.length === 0 ? (
          <div className="flex min-h-48 items-center justify-center rounded-3xl border border-dashed border-border bg-muted/30 px-4 text-center text-sm text-muted-foreground">
            Nenhuma posição aberta.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {holdings.map((holding) => (
              <div
                key={`${holding.portfolio_id}:${holding.asset_id}`}
                className="grid gap-3 py-4 first:pt-0 last:pb-0 sm:grid-cols-[1fr_auto_auto]"
              >
                <div className="min-w-0">
                  <div className="font-semibold">{holding.symbol}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    {holding.name} · {holding.portfolio_name}
                  </div>
                </div>
                <div className="text-sm sm:text-right">
                  <div className="font-medium">
                    {holding.quantity.toLocaleString("pt-BR", {
                      maximumFractionDigits: 8,
                    })}
                  </div>
                  <div className="text-xs text-muted-foreground">Quantidade</div>
                </div>
                <div className="text-sm sm:text-right">
                  <div className="font-semibold">
                    {formatCurrency(holding.invested)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    PM {formatCurrency(holding.average_cost)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function InvestmentOverview({
  metrics,
  portfolios,
  assets,
  recentOperations,
}: InvestmentOverviewProps) {
  const assetById = new Map(assets.map((asset) => [asset.id, asset]));
  const portfolioById = new Map(
    portfolios.map((portfolio) => [portfolio.id, portfolio])
  );
  const operationLabels: Record<string, string> = {
    buy: "Compra",
    sell: "Venda",
    dividend: "Dividendo",
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard
          title="Valor investido"
          value={formatCurrency(metrics.totalInvested)}
          icon={<Coins className="size-4" />}
        />
        <MetricCard
          title="Posições abertas"
          value={String(metrics.holdingsCount)}
          icon={<Layers3 className="size-4" />}
        />
        <MetricCard
          title="Proventos registrados"
          value={formatCurrency(metrics.totalIncome)}
          icon={<HandCoins className="size-4" />}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <HoldingsList holdings={metrics.holdings} />
        <Card>
          <CardHeader>
            <CardTitle>Operações recentes</CardTitle>
          </CardHeader>
          <CardContent>
            {recentOperations.length === 0 ? (
              <div className="flex min-h-48 items-center justify-center rounded-3xl border border-dashed border-border bg-muted/30 px-4 text-center text-sm text-muted-foreground">
                Nenhuma operação registrada.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {recentOperations.map((operation) => {
                  const asset = assetById.get(operation.asset_id);
                  const portfolio = portfolioById.get(operation.portfolio_id);

                  return (
                    <div
                      key={operation.id}
                      className="flex items-center justify-between gap-3 py-4 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium">
                          {asset?.symbol ?? "Ativo"} ·{" "}
                          {operationLabels[operation.type] ?? operation.type}
                        </div>
                        <div className="mt-1 truncate text-xs text-muted-foreground">
                          {portfolio?.name ?? "Carteira"} ·{" "}
                          {formatDate(operation.transaction_date)}
                        </div>
                      </div>
                      <div className="shrink-0 text-sm font-semibold">
                        {operation.type === "dividend"
                          ? formatCurrency(operation.price)
                          : `${Number(operation.quantity).toLocaleString(
                              "pt-BR",
                              { maximumFractionDigits: 8 }
                            )} un.`}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
