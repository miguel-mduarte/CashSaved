import { buildForecast } from "@/lib/forecast-engine";
import { sumMoney } from "@/lib/money";
import type { Account, CreditCard } from "@/types/account";
import type { Category } from "@/types/category";
import type { Transaction } from "@/types/transaction";
import type { PlannedExpense, PlannedExpenseOverride } from "@/types/forecast";

export type CashSnapshot = {
  accounts: Account[];
  cards: CreditCard[];
  categories: Category[];
  transactions: Transaction[];
  plans: PlannedExpense[];
  overrides: PlannedExpenseOverride[];
};

export function isPayment(t: Transaction) {
  return t.invoice_entry && t.account_id && t.type === "expense";
}

export function projectCash(data: CashSnapshot, today: string) {
  const first = today.slice(0, 7) + "-01";
  const bases = new Map(data.accounts.map((a) => [a.id, a]));
  const opening = new Map<string, number>();
  const current = new Map<string, number>();
  let warning = "";
  for (const a of data.accounts) {
    if (!a.opening_date || a.opening_date > today) continue;
    opening.set(a.id, Number(a.initial_balance));
    current.set(a.id, Number(a.initial_balance));
  }
  const transactions: Transaction[] = [];
  for (const t of data.transactions) {
    const a = t.account_id ? bases.get(t.account_id) : undefined;
    if (!a) {
      if (!t.credit_card_id || !t.invoice_entry)
        warning =
          "Há lançamentos sem conta ou de cartão sem quitação confirmada. Revise as origens e faturas em Transações.";
      continue;
    }
    if (
      !a.opening_date ||
      t.transaction_date < a.opening_date ||
      !current.has(a.id)
    )
      continue;
    const delta = (t.type === "income" ? 1 : -1) * Number(t.amount);
    if (t.transaction_date < first)
      opening.set(a.id, sumMoney([opening.get(a.id)!, delta]));
    else transactions.push(t);
    if (t.transaction_date <= today)
      current.set(a.id, sumMoney([current.get(a.id)!, delta]));
  }
  const pending =
    !data.accounts.length || current.size !== data.accounts.length;
  if (pending)
    warning =
      "Confirme o saldo e a data de abertura de cada conta em Contas antes de projetar o saldo.";
  const accounts = data.accounts.map((a) => ({
    ...a,
    currentBalance: current.get(a.id) ?? null,
  }));
  const startingBalance = sumMoney([...opening.values()]);
  const months = buildForecast({
    transactions,
    plannedExpenses: data.plans,
    plannedExpenseOverrides: data.overrides,
    startingBalance,
    reference: new Date(first + "T12:00:00"),
  });
  for (const month of months) {
    month.asOf = today;
    const days = new Map<
      string,
      { date: string; income: number; expenses: number }
    >();
    function add(date: string, type: string, value: number | string) {
      const row = days.get(date) ?? { date, income: 0, expenses: 0 };
      const key = type === "income" ? "income" : "expenses";
      row[key] = sumMoney([row[key], value]);
      days.set(date, row);
    }
    for (const t of transactions)
      if (t.transaction_date.startsWith(month.key))
        add(t.transaction_date, t.type, t.amount);
    for (const item of month.plannedItems)
      add(item.expectedDate, item.type, item.amount);
    month.cashDays = [...days.values()];
  }
  const overdue = months[0].plannedItems.some(
    (item) => item.expectedDate < today,
  );
  return {
    accounts,
    startingBalance,
    months,
    warning,
    pending,
    overdue,
    today,
  };
}
