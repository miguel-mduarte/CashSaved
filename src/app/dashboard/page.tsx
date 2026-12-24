import { readCash, CashUnavailable } from "@/lib/cash-read";
import { businessDay } from "@/lib/civil-date";
import { isPayment } from "@/lib/cash";
import { redirect } from "next/navigation";
import { FinancialOverview } from "@/components/dashboard/financial-overview";
import {
  calculateFinancialMetrics,
  getMonthRange,
  getPreviousMonthRange,
  getNextMonthRange,
} from "@/lib/financial-metrics";
import { formatMonth } from "@/lib/formatters";
import { createClient } from "@/lib/supabase/server";

function parseMonthParam(month?: string | string[]) {
  const value = Array.isArray(month) ? month[0] : month;
  if (!value) return null;

  const match = /^([0-9]{4})-([0-9]{2})$/.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  if (monthIndex < 0 || monthIndex > 11) return null;

  const date = new Date(year, monthIndex, 1);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatMonthParam(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function calculatePercentChange(current: number, previous: number) {
  if (previous === 0) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: Promise<{ month?: string | string[] }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const name =
    user.user_metadata?.full_name ?? user.user_metadata?.name ?? user.email;
  const today = businessDay();
  const selectedDate =
    parseMonthParam(params?.month) ?? new Date(today + "T12:00:00");
  const monthRange = getMonthRange(selectedDate);
  const previousMonthRange = getPreviousMonthRange(selectedDate);
  const nextMonthRange = getNextMonthRange(selectedDate);
  const prevMonth = formatMonthParam(previousMonthRange.start);
  const nextMonth = formatMonthParam(nextMonthRange.start);

  const data = await readCash(supabase);
  if (!data) return <CashUnavailable />;
  const { categories, accounts, cards } = data;
  const formCategories = categories;
  const inPeriod = (range: ReturnType<typeof getMonthRange>) =>
    data.transactions.filter(
      (t) =>
        !isPayment(t) &&
        t.transaction_date <= today &&
        t.transaction_date >= range.startDate &&
        t.transaction_date < range.endDate
    );
  const monthlyTransactions = inPeriod(monthRange);
  const previousMonthlyTransactions = inPeriod(previousMonthRange);
  const recentTransactions = data.transactions
    .filter((t) => t.transaction_date <= today)
    .slice(0, 5);
  const metrics = calculateFinancialMetrics({
    transactions: monthlyTransactions,
    categories,
  });

  const previousMetrics = calculateFinancialMetrics({
    transactions: previousMonthlyTransactions,
    categories,
  });
  const comparison = {
    balanceChange: calculatePercentChange(
      metrics.monthlyBalance,
      previousMetrics.monthlyBalance
    ),
    incomeChange: calculatePercentChange(
      metrics.monthlyIncome,
      previousMetrics.monthlyIncome
    ),
    expenseChange: calculatePercentChange(
      metrics.monthlyExpense,
      previousMetrics.monthlyExpense
    ),
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Bem-vindo, {name}
        </h1>
        <p className="text-sm text-muted-foreground">
          Resultado dos lançamentos até hoje. Pagamentos marcados como fatura
          não repetem a despesa do cartão.
        </p>
      </div>

      <FinancialOverview
        metrics={metrics}
        monthLabel={formatMonth(monthRange.start)}
        prevMonth={prevMonth}
        nextMonth={nextMonth}
        comparison={comparison}
        recentTransactions={recentTransactions}
        formCategories={formCategories}
        accounts={accounts}
        cards={cards}
      />
    </div>
  );
}
