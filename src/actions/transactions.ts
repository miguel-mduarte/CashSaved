"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  type TransactionType,
  transactionTypes,
} from "@/types/transaction";

function isTransactionType(value: FormDataEntryValue | null): value is TransactionType {
  return (
    typeof value === "string" &&
    transactionTypes.includes(value as TransactionType)
  );
}

function normalizeAmount(value: FormDataEntryValue | null) {
  if (typeof value !== "string") {
    return null;
  }

  const amount = Number(value.replace(",", "."));

  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  return Number(amount.toFixed(2));
}

function normalizeText(value: FormDataEntryValue | null) {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim();
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return !Number.isNaN(date.getTime());
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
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

async function resolveCategoryId({
  categoryValue,
  userId,
  supabase,
}: {
  categoryValue: FormDataEntryValue | null;
  userId: string;
  supabase: Awaited<ReturnType<typeof createClient>>;
}) {
  const categoryId = normalizeText(categoryValue);

  if (!categoryId || categoryId === "none") {
    return null;
  }

  if (!isUuid(categoryId)) {
    return undefined;
  }

  const { data, error } = await supabase
    .from("categories")
    .select("id")
    .eq("id", categoryId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) {
    return undefined;
  }

  return data.id;
}

function refreshTransactionData() {
  revalidatePath("/dashboard/transactions");
  revalidatePath("/dashboard");
}

export async function createTransaction(formData: FormData) {
  const type = formData.get("type");
  const title = normalizeText(formData.get("title"));
  const description = normalizeText(formData.get("description"));
  const amount = normalizeAmount(formData.get("amount"));
  const transactionDate = normalizeText(formData.get("transaction_date"));

  if (
    !isTransactionType(type) ||
    !title ||
    amount === null ||
    !isValidDate(transactionDate)
  ) {
    redirect("/dashboard/transactions?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const categoryId = await resolveCategoryId({
    categoryValue: formData.get("category_id"),
    userId: user.id,
    supabase,
  });

  if (categoryId === undefined) {
    redirect("/dashboard/transactions?status=invalid");
  }

  const { error } = await supabase.from("transactions").insert({
    user_id: user.id,
    category_id: categoryId,
    title,
    description: description || null,
    amount,
    type,
    transaction_date: transactionDate,
  });

  if (error) {
    console.error("Failed to create transaction", error);
    redirect("/dashboard/transactions?status=error");
  }

  refreshTransactionData();
  redirect("/dashboard/transactions?status=created");
}

export async function updateTransaction(formData: FormData) {
  const transactionId = normalizeText(formData.get("id"));
  const type = formData.get("type");
  const title = normalizeText(formData.get("title"));
  const description = normalizeText(formData.get("description"));
  const amount = normalizeAmount(formData.get("amount"));
  const transactionDate = normalizeText(formData.get("transaction_date"));

  if (
    !isUuid(transactionId) ||
    !isTransactionType(type) ||
    !title ||
    amount === null ||
    !isValidDate(transactionDate)
  ) {
    redirect("/dashboard/transactions?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const categoryId = await resolveCategoryId({
    categoryValue: formData.get("category_id"),
    userId: user.id,
    supabase,
  });

  if (categoryId === undefined) {
    redirect("/dashboard/transactions?status=invalid");
  }

  const { count, error } = await supabase
    .from("transactions")
    .update(
      {
        category_id: categoryId,
        title,
        description: description || null,
        amount,
        transaction_date: transactionDate,
      },
      { count: "exact" }
    )
    .eq("id", transactionId)
    .eq("user_id", user.id);

  if (error) {
    console.error("Failed to update transaction", error);
    redirect("/dashboard/transactions?status=error");
  }

  if (count === 0) {
    redirect("/dashboard/transactions?status=not-found");
  }

  refreshTransactionData();
  redirect("/dashboard/transactions?status=updated");
}

export async function deleteTransaction(formData: FormData) {
  const transactionId = normalizeText(formData.get("id"));

  if (!isUuid(transactionId)) {
    redirect("/dashboard/transactions?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();

  const { count, error } = await supabase
    .from("transactions")
    .delete({ count: "exact" })
    .eq("id", transactionId)
    .eq("user_id", user.id);

  if (error) {
    console.error("Failed to delete transaction", error);
    redirect("/dashboard/transactions?status=error");
  }

  if (count === 0) {
    redirect("/dashboard/transactions?status=not-found");
  }

  refreshTransactionData();
  redirect("/dashboard/transactions?status=deleted");
}
