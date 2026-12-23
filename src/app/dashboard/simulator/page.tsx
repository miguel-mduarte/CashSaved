import { sumMoney } from "@/lib/money";
import { redirect } from "next/navigation";
import { InstallmentSimulator } from "@/components/forecast/installment-simulator";
import { buildForecast, getForecastRange } from "@/lib/forecast-engine";
import { createClient } from "@/lib/supabase/server";
import type { PlannedExpense, PlannedExpenseOverride } from "@/types/forecast";
import type { Transaction } from "@/types/transaction";

export default async function SimulatorRoute() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const range = getForecastRange();
  const [
    transactionsResult,
    plannedExpensesResult,
    overridesResult,
    accountsResult,
  ] = await Promise.all([
    supabase
      .from("transactions")
      .select(
        "id, user_id, category_id, title, description, amount, type, transaction_date, created_at, updated_at"
      )
      .eq("user_id", user.id)
      .gte("transaction_date", range.startDate)
      .lt("transaction_date", range.endDate),
    supabase
      .from("planned_expenses")
      .select(
        "id, user_id, title, description, amount, type, recurrence, recurrence_interval, expected_date, recurrence_end_date, created_at, updated_at"
      )
      .eq("user_id", user.id)
      .lt("expected_date", range.endDate)
      .order("expected_date", { ascending: true }),
    supabase
      .from("planned_expense_overrides")
      .select(
        "id, user_id, planned_expense_id, month, title, description, amount, expected_date, is_skipped, created_at, updated_at"
      )
      .eq("user_id", user.id)
      .gte("month", range.startDate)
      .lt("month", range.endDate),
    supabase.from("accounts").select("initial_balance").eq("user_id", user.id),
  ]);

  const transactions = (transactionsResult.data ?? []) as Transaction[];
  const plannedExpenses = (plannedExpensesResult.data ?? []) as PlannedExpense[];
  const plannedExpenseOverrides = (overridesResult.data ??
    []) as PlannedExpenseOverride[];
  const startingBalance = sumMoney((accountsResult.data ?? []).map(account => account.initial_balance));
  const months = buildForecast({
    transactions,
    plannedExpenses,
    plannedExpenseOverrides,
    startingBalance,
  });

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Simulador de parcelamento
        </h1>
        <p className="text-sm text-muted-foreground">
          Veja o impacto de uma compra à vista ou parcelada sobre a sua
          previsão.
        </p>
      </div>

      <InstallmentSimulator months={months} startingBalance={startingBalance} />
    </div>
  );
}
