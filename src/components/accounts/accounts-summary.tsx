import { CreditCard, PiggyBank, TrendingDown, Wallet } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { AccountsSummary as AccountsSummaryData } from "@/types/account";

function SummaryStat({
  title,
  value,
  icon,
  emphasis,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  emphasis?: "negative";
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-xs text-muted-foreground">{title}</div>
        <div
          className={cn(
            "truncate text-base font-semibold tabular-nums",
            emphasis === "negative" && "text-destructive"
          )}
        >
          {value}
        </div>
      </div>
    </div>
  );
}

export function AccountsSummary({ summary }: { summary: AccountsSummaryData }) {
  return (
    <Card>
      <CardContent className="grid grid-cols-2 gap-x-4 gap-y-5 lg:grid-cols-4">
        <SummaryStat
          title="Saldo em contas"
          value={
            summary.totalBalance == null
              ? "Pendente"
              : formatCurrency(summary.totalBalance)
          }
          icon={<Wallet className="size-4" />}
          emphasis={
            summary.totalBalance != null && summary.totalBalance < 0
              ? "negative"
              : undefined
          }
        />
        <SummaryStat
          title="Limite total"
          value={formatCurrency(summary.totalLimit)}
          icon={<CreditCard className="size-4" />}
        />
        <SummaryStat
          title="Limite utilizado"
          value={formatCurrency(summary.usedLimit)}
          icon={<TrendingDown className="size-4" />}
        />
        <SummaryStat
          title="Limite disponível"
          value={formatCurrency(summary.availableLimit)}
          icon={<PiggyBank className="size-4" />}
        />
      </CardContent>
    </Card>
  );
}
