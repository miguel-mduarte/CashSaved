import Link from "next/link";
import {
  type CategoryBreakdownItem,
  type FinancialMetrics,
} from "@/lib/financial-metrics";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { Account, CreditCard } from "@/types/account";
import type { Category } from "@/types/category";
import type { Transaction } from "@/types/transaction";
import { CollapsibleSection } from "@/components/ui/collapsible-section";
import { BalanceHero } from "./balance-hero";
import { QuickActions } from "./quick-actions";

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
  // Dados para o atalho "Lançar" (abre o form de nova transação).
  formCategories: Category[];
  accounts: Account[];
  cards: CreditCard[];
};

function CategoryBreakdownContent({
  items,
}: {
  items: CategoryBreakdownItem[];
}) {
  if (items.length === 0) {
    return (
      <div className="flex min-h-32 items-center justify-center rounded-3xl border border-dashed border-border bg-muted/30 px-4 text-center text-sm text-muted-foreground">
        Nenhuma despesa registrada neste mês.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {items.slice(0, 5).map((item) => (
        <div key={item.id} className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="truncate text-sm font-medium">{item.name}</span>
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
  );
}

function RecentTransactionsContent({
  transactions,
}: {
  transactions: Transaction[];
}) {
  if (transactions.length === 0) {
    return (
      <div className="flex min-h-32 items-center justify-center rounded-3xl border border-dashed border-border bg-muted/30 px-4 text-center text-sm text-muted-foreground">
        Nenhuma transação recente.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="divide-y divide-border">
        {transactions.map((transaction) => {
          const isIncome = transaction.type === "income";

          return (
            <div
              key={transaction.id}
              className="flex items-center justify-between gap-4 py-3 first:pt-0"
            >
              <div className="min-w-0">
                <div className="truncate font-medium">{transaction.title}</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {formatDate(transaction.transaction_date)}
                </div>
              </div>
              <div className="shrink-0">
                <div
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-2 py-1 text-sm font-semibold",
                    isIncome
                      ? "bg-success/5 text-success"
                      : "bg-destructive/5 text-destructive"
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
      <Link
        href="/dashboard/transactions"
        className="pt-1 text-center text-sm font-medium text-primary hover:underline"
      >
        Ver todas as transações
      </Link>
    </div>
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
  formCategories,
  accounts,
  cards,
}: FinancialOverviewProps) {
  return (
    <div className="flex flex-col gap-5">
      <BalanceHero
        monthLabel={monthLabel}
        prevMonth={prevMonth}
        nextMonth={nextMonth}
        balance={formatCurrency(metrics.monthlyBalance)}
        income={formatCurrency(metrics.monthlyIncome)}
        expense={formatCurrency(metrics.monthlyExpense)}
        balanceChangeLabel={formatChange(comparison.balanceChange)}
        balancePositive={metrics.monthlyBalance >= 0}
      />

      <QuickActions
        categories={formCategories}
        accounts={accounts}
        cards={cards}
      />

      <CollapsibleSection
        title="Top categorias de despesas"
        indicator={
          metrics.categoryBreakdown.length > 0
            ? `${metrics.categoryBreakdown.length}`
            : undefined
        }
      >
        <CategoryBreakdownContent items={metrics.categoryBreakdown} />
      </CollapsibleSection>

      <CollapsibleSection title="Transações recentes" defaultOpen>
        <RecentTransactionsContent transactions={recentTransactions} />
      </CollapsibleSection>
    </div>
  );
}
