import { CreditCard, PiggyBank, TrendingDown, Wallet } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCurrency } from "@/lib/formatters";
import type { AccountsSummary as AccountsSummaryData } from "@/types/account";

function SummaryCard({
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
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-sm text-muted-foreground">{title}</CardTitle>
        <div className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
          {icon}
        </div>
      </CardHeader>
      <CardContent>
        <span
          className={
            emphasis === "negative"
              ? "text-2xl font-semibold text-destructive"
              : "text-2xl font-semibold"
          }
        >
          {value}
        </span>
      </CardContent>
    </Card>
  );
}

export function AccountsSummary({ summary }: { summary: AccountsSummaryData }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <SummaryCard
        title="Saldo total"
        value={formatCurrency(summary.totalBalance)}
        icon={<Wallet className="size-4" />}
        emphasis={summary.totalBalance < 0 ? "negative" : undefined}
      />
      <SummaryCard
        title="Limite total"
        value={formatCurrency(summary.totalLimit)}
        icon={<CreditCard className="size-4" />}
      />
      <SummaryCard
        title="Limite utilizado"
        value={formatCurrency(summary.usedLimit)}
        icon={<TrendingDown className="size-4" />}
      />
      <SummaryCard
        title="Limite disponível"
        value={formatCurrency(summary.availableLimit)}
        icon={<PiggyBank className="size-4" />}
      />
    </div>
  );
}
