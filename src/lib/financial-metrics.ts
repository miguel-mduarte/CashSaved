import { cents, reais } from "@/lib/money";
import type { Transaction } from "@/types/transaction";

export type Category = {
  id: string;
  name: string;
  color: string | null;
};

export type CategoryBreakdownItem = {
  id: string;
  name: string;
  amount: number;
  percentage: number;
  color: string;
};

export type FinancialMetrics = {
  monthlyBalance: number;
  monthlyIncome: number;
  monthlyExpense: number;
  categoryBreakdown: CategoryBreakdownItem[];
};

const fallbackCategoryColors = [
  "var(--success)",
  "var(--primary)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

export function getMonthRange(date = new Date()) {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 1);

  return {
    start,
    end,
    startDate: toDateValue(start),
    endDate: toDateValue(end),
  };
}

export function getCurrentMonthRange(now = new Date()) {
  return getMonthRange(now);
}

export function getPreviousMonthRange(date = new Date()) {
  return getMonthRange(new Date(date.getFullYear(), date.getMonth() - 1, 1));
}

export function getNextMonthRange(date = new Date()) {
  return getMonthRange(new Date(date.getFullYear(), date.getMonth() + 1, 1));
}

export function toDateValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function calculateFinancialMetrics({
  transactions,
  categories,
}: {
  transactions: Transaction[];
  categories: Category[];
}): FinancialMetrics {
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const expensesByCategory = new Map<string, CategoryBreakdownItem>();

  let monthlyIncome = 0;
  let monthlyExpense = 0;

  transactions.forEach((transaction) => {
    const amount = cents(transaction.amount);

    if (transaction.type === "income") {
      monthlyIncome += amount;
      return;
    }

    monthlyExpense += amount;

    const categoryId = transaction.category_id ?? "uncategorized";
    const category = transaction.category_id
      ? categoryById.get(transaction.category_id)
      : null;
    const existing = expensesByCategory.get(categoryId);

    if (existing) {
      existing.amount += amount;
      return;
    }

    expensesByCategory.set(categoryId, {
      id: categoryId,
      name: category?.name ?? "Sem categoria",
      amount,
      percentage: 0,
      color:
        category?.color ??
        fallbackCategoryColors[expensesByCategory.size % fallbackCategoryColors.length],
    });
  });

  const categoryBreakdown = [...expensesByCategory.values()]
    .map((item) => ({
      ...item,
      amount: reais(item.amount),
      percentage: monthlyExpense > 0 ? (item.amount / monthlyExpense) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    monthlyBalance: reais(monthlyIncome - monthlyExpense),
    monthlyIncome: reais(monthlyIncome),
    monthlyExpense: reais(monthlyExpense),
    categoryBreakdown,
  };
}
