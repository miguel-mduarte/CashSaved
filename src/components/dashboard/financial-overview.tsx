import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowLeft,
  ArrowRight,
  ChartNoAxesColumn,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  type CategoryBreakdownItem,
  type FinancialMetrics,
} from "@/lib/financial-metrics";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { Transaction } from "@/types/transaction";

type Accent = "neutral" | "success" | "destructive";

type MonthComparison = {
  balanceChange: number | null;
  incomeChange: number | null;
  expenseChange: number | null;
};

type FinancialOverviewProps = {
  metrics: FinancialMetrics;
  monthLabel: string;
  prevMonth: string;
  nextMonth: string;
  comparison: MonthComparison;
  recentTransactions: Transaction[];
};

type SummaryCardProps = {
  title: string;
  amount: string;
  detail: string;
  icon: React.ReactNode;
  accent?: Accent;
};

const accentBorder: Record<Accent, string> = {
  neutral: "border-b-4 border-border",
  success: "border-b-4 border-success",
  destructive: "border-b-4 border-destructive",
};

const accentIcon: Record<Accent, string> = {
  neutral: "bg-muted text-muted-foreground",
  success: "bg-success/10 text-success",
  destructive: "bg-destructive/10 text-destructive",
};

function SummaryCard({
  title,
  amount,
  detail,
  icon,
  accent = "neutral",
}: SummaryCardProps) {
  return (
    <Card className={cn(accentBorder[accent])}>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-sm text-muted-foreground">{title}</CardTitle>
        <div
          className={cn(
            "flex size-9 items-center justify-center rounded-full",
            accentIcon[accent]
          )}
        >
          {icon}
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-1">
          <span className="text-2xl font-semibold">{amount}</span>
          <span className="text-xs text-muted-foreground">{detail}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function CategoryBreakdown({
  items,
}: {
  items: CategoryBreakdownItem[];
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Top categorias de despesas</CardTitle>
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted/20 text-primary">
          <ChartNoAxesColumn className="size-4" />
        </div>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <div className="flex min-h-48 items-center justify-center rounded-3xl border border-dashed border-border bg-muted/30 px-4 text-center text-sm text-muted-foreground">
            Nenhuma despesa registrada neste mês.
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {items.slice(0, 5).map((item) => (
              <div key={item.id} className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate text-sm font-medium">
                      {item.name}
                    </span>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-sm font-semibold">
                      {formatCurrency(item.amount)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {item.percentage.toFixed(0)}%
                    </div>
                  </div>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(item.percentage, 3)}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function MobileBalanceCard({
  metrics,
  monthLabel,
  comparison,
}: {
  metrics: FinancialMetrics;
  monthLabel: string;
  comparison: MonthComparison;
}) {
  return (
    <Card className="sm:hidden">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>
          <span>Saldo do mês</span>
          <span className="block text-xs font-normal text-muted-foreground">
            {monthLabel}
          </span>
        </CardTitle>
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted/20 text-primary">
          <Wallet className="size-4" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className=" gap-3 rounded-2xl border border-border bg-transparent p-3">
            <div className="text-2xl font-semibold">
              {formatCurrency(metrics.monthlyBalance)}
            </div>
            <div className="text-xs text-muted-foreground">
              {formatChange(comparison.balanceChange)}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-3 rounded-2xl border border-border bg-transparent p-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-success/5 text-success">
                <TrendingUp className="size-4" />
              </div>
              <div>
                <div className="text-xs font-medium text-muted-foreground">Receitas</div>
                <div className="text-sm font-semibold">{formatCurrency(metrics.monthlyIncome)}</div>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-border bg-transparent p-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-destructive/5 text-destructive">
                <TrendingDown className="size-4" />
              </div>
              <div>
                <div className="text-xs font-medium text-muted-foreground">Despesas</div>
                <div className="text-sm font-semibold">{formatCurrency(metrics.monthlyExpense)}</div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function RecentTransactions({
  transactions,
}: {
  transactions: Transaction[];
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <CardTitle>Transações recentes</CardTitle>
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/transactions"
            className="text-sm font-medium text-primary hover:underline"
          >
            Ver todas
          </Link>
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted/20 text-primary">
            <ArrowLeftRight className="size-4" />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {transactions.length === 0 ? (
          <div className="flex min-h-48 items-center justify-center rounded-3xl border border-dashed border-border bg-muted/30 px-4 text-center text-sm text-muted-foreground">
            Nenhuma transação recente.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {transactions.map((transaction) => {
              const isIncome = transaction.type === "income";

              return (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium">
                      {transaction.title}
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {formatDate(transaction.transaction_date)}
                    </div>
                  </div>
                  <div className="shrink-0">
                    <div
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full px-2 py-1 text-sm font-semibold",
                        isIncome ? "bg-success/5 text-success" : "bg-destructive/5 text-destructive"
                      )}
                    >
                      <span>{isIncome ? "+" : "-"}</span>
                      <span>{formatCurrency(transaction.amount)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function formatChange(value: number | null) {
  if (value === null) {
    return "vs mês anterior";
  }

  const sign = value >= 0 ? "+" : "";
  return `${sign}${value.toFixed(0)}% vs mês anterior`;
}

export function FinancialOverview({
  metrics,
  monthLabel,
  prevMonth,
  nextMonth,
  comparison,
  recentTransactions,
}: FinancialOverviewProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="justify-center flex flex-wrap items-center gap-2">
          <Link
            href={`/dashboard?month=${prevMonth}`}
            className="inline-flex items-center justify-center rounded-full border border-border bg-background px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted/50"
            aria-label="Ver mês anterior"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <span className="text-base font-semibold">{monthLabel}</span>
          <Link
            href={`/dashboard?month=${nextMonth}`}
            className="inline-flex items-center justify-center rounded-full border border-border bg-background px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted/50"
            aria-label="Ver próximo mês"
          >
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>

      <div className="grid gap-4">
        <MobileBalanceCard
          metrics={metrics}
          monthLabel={monthLabel}
          comparison={comparison}
        />
        <div className="hidden sm:grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <SummaryCard
            title="Saldo do mês"
            amount={formatCurrency(metrics.monthlyBalance)}
            detail={`${monthLabel} · ${formatChange(comparison.balanceChange)}`}
            icon={<Wallet className="size-4" />}
            accent={metrics.monthlyBalance >= 0 ? "success" : "destructive"}
          />
          <SummaryCard
            title="Receitas do mês"
            amount={formatCurrency(metrics.monthlyIncome)}
            detail={`Total de entradas · ${formatChange(
              comparison.incomeChange
            )}`}
            icon={<TrendingUp className="size-4" />}
            accent="success"
          />
          <SummaryCard
            title="Despesas do mês"
            amount={formatCurrency(metrics.monthlyExpense)}
            detail={`Total de saídas · ${formatChange(
              comparison.expenseChange
            )}`}
            icon={<TrendingDown className="size-4" />}
            accent="destructive"
          />
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(320px,0.9fr)_1.1fr]">
        <CategoryBreakdown items={metrics.categoryBreakdown} />
        <RecentTransactions transactions={recentTransactions} />
      </div>
    </div>
  );
}
