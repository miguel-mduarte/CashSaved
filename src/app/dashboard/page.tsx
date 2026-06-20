import { redirect } from "next/navigation";
import { FinancialOverview } from "@/components/dashboard/financial-overview";
import {
  type Category,
  calculateFinancialMetrics,
  getMonthRange,
  getPreviousMonthRange,
  getNextMonthRange,
} from "@/lib/financial-metrics";
import { formatMonth } from "@/lib/formatters";
import { createClient } from "@/lib/supabase/server";
import type { Transaction } from "@/types/transaction";
import type { Category as FormCategory } from "@/types/category";
import type { Account, CreditCard } from "@/types/account";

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
  const selectedDate = parseMonthParam(params?.month) ?? new Date();
  const monthRange = getMonthRange(selectedDate);
  const previousMonthRange = getPreviousMonthRange(selectedDate);
  const nextMonthRange = getNextMonthRange(selectedDate);
  const prevMonth = formatMonthParam(previousMonthRange.start);
  const nextMonth = formatMonthParam(nextMonthRange.start);

  const [
    monthlyTransactionsResult,
    previousMonthlyTransactionsResult,
    recentTransactionsResult,
    categoriesResult,
    formCategoriesResult,
    accountsResult,
    cardsResult,
  ] = await Promise.all([
    supabase
      .from("transactions")
      .select(
        "id, user_id, category_id, title, description, amount, type, transaction_date, created_at, updated_at"
      )
      .eq("user_id", user.id)
      .gte("transaction_date", monthRange.startDate)
      .lt("transaction_date", monthRange.endDate)
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("transactions")
      .select(
        "id, user_id, category_id, title, description, amount, type, transaction_date, created_at, updated_at"
      )
      .eq("user_id", user.id)
      .gte("transaction_date", previousMonthRange.startDate)
      .lt("transaction_date", previousMonthRange.endDate)
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("transactions")
      .select(
        "id, user_id, category_id, title, description, amount, type, transaction_date, created_at, updated_at"
      )
      .eq("user_id", user.id)
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("categories")
      .select("id, name, color")
      .eq("user_id", user.id),
    supabase
      .from("categories")
      .select("id, user_id, name, color, type, created_at, updated_at")
      .eq("user_id", user.id)
      .order("name"),
    supabase
      .from("accounts")
      .select(
        "id, user_id, name, bank, type, initial_balance, color, created_at, updated_at"
      )
      .eq("user_id", user.id)
      .order("name"),
    supabase
      .from("credit_cards")
      .select(
        "id, user_id, account_id, name, bank, brand, credit_limit, used_amount, closing_day, due_day, color, created_at, updated_at"
      )
      .eq("user_id", user.id)
      .order("name"),
  ]);

  const monthlyTransactions = (monthlyTransactionsResult.data ??
    []) as Transaction[];
  const previousMonthlyTransactions = (
    previousMonthlyTransactionsResult.data ?? []
  ) as Transaction[];
  const recentTransactions = (recentTransactionsResult.data ??
    []) as Transaction[];
  const categories = (categoriesResult.data ?? []) as Category[];
  const formCategories = (formCategoriesResult.data ?? []) as FormCategory[];
  const accounts = (accountsResult.data ?? []) as Account[];
  const cards = (cardsResult.data ?? []) as CreditCard[];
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
          Aqui está um resumo das suas finanças.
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
