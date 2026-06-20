"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { PlannedEntryType, PlannedRecurrence } from "@/types/forecast";

const plannedEntryTypes = new Set<PlannedEntryType>(["income", "expense"]);
const plannedRecurrences = new Set<PlannedRecurrence>([
  "once",
  "monthly",
  "yearly",
]);

function normalizeText(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeAmount(value: FormDataEntryValue | null) {
  const amount = Number(normalizeText(value).replace(",", "."));

  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  return Number(amount.toFixed(2));
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

function isValidDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function normalizeType(value: FormDataEntryValue | null) {
  const type = normalizeText(value) as PlannedEntryType;

  return plannedEntryTypes.has(type) ? type : null;
}

function normalizeRecurrence(value: FormDataEntryValue | null) {
  const recurrence = normalizeText(value) as PlannedRecurrence;

  return plannedRecurrences.has(recurrence) ? recurrence : null;
}

function normalizeInterval(value: FormDataEntryValue | null) {
  const n = Math.round(Number(normalizeText(value)));

  return Number.isFinite(n) && n >= 1 ? n : 1;
}

function normalizeOptionalDate(value: FormDataEntryValue | null) {
  const date = normalizeText(value);

  if (!date) {
    return null;
  }

  return isValidDate(date) ? date : undefined;
}

function monthStart(value: string) {
  return `${value.slice(0, 7)}-01`;
}

async function getAuthenticatedContext() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return { supabase, user };
}

function refreshForecast() {
  revalidatePath("/dashboard/forecast");
  revalidatePath("/dashboard");
}

export async function createPlannedExpense(formData: FormData) {
  const title = normalizeText(formData.get("title"));
  const description = normalizeText(formData.get("description"));
  const amount = normalizeAmount(formData.get("amount"));
  const type = normalizeType(formData.get("type"));
  const recurrence = normalizeRecurrence(formData.get("recurrence"));
  const recurrenceInterval = normalizeInterval(formData.get("recurrence_interval"));
  const expectedDate = normalizeText(formData.get("expected_date"));
  const recurrenceEndDate = normalizeOptionalDate(
    formData.get("recurrence_end_date")
  );

  if (
    !title ||
    amount === null ||
    !type ||
    !recurrence ||
    !isValidDate(expectedDate) ||
    recurrenceEndDate === undefined ||
    Boolean(recurrenceEndDate && recurrenceEndDate < expectedDate)
  ) {
    redirect("/dashboard/forecast?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const { error } = await supabase.from("planned_expenses").insert({
    user_id: user.id,
    title,
    description: description || null,
    amount,
    type,
    recurrence,
    recurrence_interval: recurrence === "monthly" ? recurrenceInterval : 1,
    expected_date: expectedDate,
    recurrence_end_date:
      recurrence !== "once" ? recurrenceEndDate : null,
  });

  if (error) {
    console.error("Failed to create planned expense", error);
    redirect("/dashboard/forecast?status=error");
  }

  refreshForecast();
  redirect("/dashboard/forecast?status=created");
}

export async function updatePlannedExpense(formData: FormData) {
  const id = normalizeText(formData.get("id"));
  const title = normalizeText(formData.get("title"));
  const description = normalizeText(formData.get("description"));
  const amount = normalizeAmount(formData.get("amount"));
  const type = normalizeType(formData.get("type"));
  const recurrence = normalizeRecurrence(formData.get("recurrence"));
  const recurrenceInterval = normalizeInterval(formData.get("recurrence_interval"));
  const expectedDate = normalizeText(formData.get("expected_date"));
  const recurrenceEndDate = normalizeOptionalDate(
    formData.get("recurrence_end_date")
  );

  if (
    !isUuid(id) ||
    !title ||
    amount === null ||
    !type ||
    !recurrence ||
    !isValidDate(expectedDate) ||
    recurrenceEndDate === undefined ||
    Boolean(recurrenceEndDate && recurrenceEndDate < expectedDate)
  ) {
    redirect("/dashboard/forecast?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const { count, error } = await supabase
    .from("planned_expenses")
    .update(
      {
        title,
        description: description || null,
        amount,
        type,
        recurrence,
        recurrence_interval: recurrence === "monthly" ? recurrenceInterval : 1,
        expected_date: expectedDate,
        recurrence_end_date:
          recurrence !== "once" ? recurrenceEndDate : null,
      },
      { count: "exact" }
    )
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    console.error("Failed to update planned expense", error);
    redirect("/dashboard/forecast?status=error");
  }

  if (count === 0) {
    redirect("/dashboard/forecast?status=not-found");
  }

  refreshForecast();
  redirect("/dashboard/forecast?status=updated");
}

export async function upsertPlannedExpenseOverride(formData: FormData) {
  const plannedExpenseId = normalizeText(formData.get("planned_expense_id"));
  const month = normalizeText(formData.get("month"));
  const title = normalizeText(formData.get("title"));
  const description = normalizeText(formData.get("description"));
  const amount = normalizeAmount(formData.get("amount"));
  const expectedDate = normalizeText(formData.get("expected_date"));

  if (
    !isUuid(plannedExpenseId) ||
    !isValidDate(month) ||
    month !== monthStart(month) ||
    amount === null ||
    !isValidDate(expectedDate) ||
    monthStart(expectedDate) !== month
  ) {
    redirect("/dashboard/forecast?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const { data: plannedExpense, error: plannedExpenseError } = await supabase
    .from("planned_expenses")
    .select("id")
    .eq("id", plannedExpenseId)
    .eq("user_id", user.id)
    .eq("recurrence", "monthly")
    .maybeSingle();

  if (plannedExpenseError) {
    console.error("Failed to validate planned expense override", plannedExpenseError);
    redirect("/dashboard/forecast?status=error");
  }

  if (!plannedExpense) {
    redirect("/dashboard/forecast?status=not-found");
  }

  const { error } = await supabase.from("planned_expense_overrides").upsert(
    {
      user_id: user.id,
      planned_expense_id: plannedExpenseId,
      month,
      title: title || null,
      description: description || null,
      amount,
      expected_date: expectedDate,
      is_skipped: false,
    },
    { onConflict: "planned_expense_id,month" }
  );

  if (error) {
    console.error("Failed to upsert planned expense override", error);
    redirect("/dashboard/forecast?status=error");
  }

  refreshForecast();
  redirect("/dashboard/forecast?status=override-updated");
}

export async function deletePlannedExpenseOverride(formData: FormData) {
  const plannedExpenseId = normalizeText(formData.get("planned_expense_id"));
  const month = normalizeText(formData.get("month"));

  if (
    !isUuid(plannedExpenseId) ||
    !isValidDate(month) ||
    month !== monthStart(month)
  ) {
    redirect("/dashboard/forecast?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const { error } = await supabase
    .from("planned_expense_overrides")
    .delete()
    .eq("planned_expense_id", plannedExpenseId)
    .eq("month", month)
    .eq("user_id", user.id);

  if (error) {
    console.error("Failed to delete planned expense override", error);
    redirect("/dashboard/forecast?status=error");
  }

  refreshForecast();
  redirect("/dashboard/forecast?status=override-reset");
}

export async function deletePlannedExpense(formData: FormData) {
  const id = normalizeText(formData.get("id"));

  if (!isUuid(id)) {
    redirect("/dashboard/forecast?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const { count, error } = await supabase
    .from("planned_expenses")
    .delete({ count: "exact" })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    console.error("Failed to delete planned expense", error);
    redirect("/dashboard/forecast?status=error");
  }

  if (count === 0) {
    redirect("/dashboard/forecast?status=not-found");
  }

  refreshForecast();
  redirect("/dashboard/forecast?status=deleted");
}
