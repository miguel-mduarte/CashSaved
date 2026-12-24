"use server";
import { isCivilDate } from "@/lib/civil-date";
import { positiveMoney as normalizeAmount } from "@/lib/money";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { type TransactionType, transactionTypes } from "@/types/transaction";

function isTransactionType(
  value: FormDataEntryValue | null
): value is TransactionType {
  return (
    typeof value === "string" &&
    transactionTypes.includes(value as TransactionType)
  );
}

function normalizeText(value: FormDataEntryValue | null) {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim();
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
  type,
  userId,
  supabase,
}: {
  type: TransactionType;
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
    .eq("type", type)
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) {
    return undefined;
  }

  return data.id;
}

// Resolve o vínculo "account:<id>" | "card:<id>" | "none" garantindo posse.
async function resolveTransactionSource({
  value,
  userId,
  supabase,
}: {
  value: FormDataEntryValue | null;
  userId: string;
  supabase: Awaited<ReturnType<typeof createClient>>;
}) {
  const raw = normalizeText(value);

  if (!raw || raw === "none") {
    return { account_id: null, credit_card_id: null };
  }

  const separator = raw.indexOf(":");
  const kind = separator === -1 ? "" : raw.slice(0, separator);
  const id = separator === -1 ? "" : raw.slice(separator + 1);

  if (!isUuid(id) || (kind !== "account" && kind !== "card")) {
    return undefined;
  }

  const table = kind === "account" ? "accounts" : "credit_cards";
  const { data, error } = await supabase
    .from(table)
    .select("id")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) {
    return undefined;
  }

  return kind === "account"
    ? { account_id: data.id, credit_card_id: null }
    : { account_id: null, credit_card_id: data.id };
}

function refreshTransactionData() {
  revalidatePath("/dashboard/transactions");
  revalidatePath("/dashboard/accounts");
  revalidatePath("/dashboard/simulator");
  revalidatePath("/dashboard/forecast");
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
    !isCivilDate(transactionDate)
  ) {
    redirect("/dashboard/transactions?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const categoryId = await resolveCategoryId({
    type,
    categoryValue: formData.get("category_id"),
    userId: user.id,
    supabase,
  });

  if (categoryId === undefined) {
    redirect("/dashboard/transactions?status=invalid");
  }

  const source = await resolveTransactionSource({
    value: formData.get("source"),
    userId: user.id,
    supabase,
  });

  if (source === undefined) {
    redirect("/dashboard/transactions?status=invalid");
  }

  const { error } = await supabase.from("transactions").insert({
    user_id: user.id,
    category_id: categoryId,
    account_id: source.account_id,
    credit_card_id: source.credit_card_id,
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
    !isCivilDate(transactionDate)
  ) {
    redirect("/dashboard/transactions?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const categoryId = await resolveCategoryId({
    type,
    categoryValue: formData.get("category_id"),
    userId: user.id,
    supabase,
  });

  if (categoryId === undefined) {
    redirect("/dashboard/transactions?status=invalid");
  }

  const source = await resolveTransactionSource({
    value: formData.get("source"),
    userId: user.id,
    supabase,
  });

  if (source === undefined) {
    redirect("/dashboard/transactions?status=invalid");
  }

  const { count, error } = await supabase
    .from("transactions")
    .update(
      {
        category_id: categoryId,
        invoice_entry: Boolean(
          (source.account_id || source.credit_card_id) &&
          formData.get("invoice_entry") === "on"
        ),
        account_id: source.account_id,
        credit_card_id: source.credit_card_id,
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

export async function bulkDeleteTransactions(formData: FormData) {
  const ids = formData.getAll("ids").map(String).filter(isUuid);

  if (ids.length === 0) {
    redirect("/dashboard/transactions?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const { error } = await supabase
    .from("transactions")
    .delete()
    .in("id", ids)
    .eq("user_id", user.id);

  if (error) {
    console.error("Failed to bulk delete transactions", error);
    redirect("/dashboard/transactions?status=error");
  }

  refreshTransactionData();
  redirect("/dashboard/transactions?status=bulk-deleted");
}

// Variantes sem redirect — usadas pelos componentes com Optimistic UI.
// Retornam { ok } em vez de redirecionar para que o estado seja revertido
// pelo useOptimistic em caso de falha.

export async function deleteTransactionById(
  id: string
): Promise<{ ok: boolean }> {
  if (!isUuid(id)) return { ok: false };

  const { supabase, user } = await getAuthenticatedContext();
  const { count, error } = await supabase
    .from("transactions")
    .delete({ count: "exact" })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error || !count) {
    console.error("Failed to delete transaction", error);
    return { ok: false };
  }

  refreshTransactionData();
  return { ok: true };
}

export async function bulkDeleteTransactionsByIds(
  ids: string[]
): Promise<{ ok: boolean }> {
  const validIds = ids.filter(isUuid);
  if (!validIds.length) return { ok: false };

  const { supabase, user } = await getAuthenticatedContext();
  const { error } = await supabase
    .from("transactions")
    .delete()
    .in("id", validIds)
    .eq("user_id", user.id);

  if (error) {
    console.error("Failed to bulk delete transactions", error);
    return { ok: false };
  }

  refreshTransactionData();
  return { ok: true };
}

export async function createTransactionAction(
  formData: FormData
): Promise<{ ok: boolean }> {
  const type = formData.get("type");
  const title = normalizeText(formData.get("title"));
  const description = normalizeText(formData.get("description"));
  const amount = normalizeAmount(formData.get("amount"));
  const transactionDate = normalizeText(formData.get("transaction_date"));

  if (
    !isTransactionType(type) ||
    !title ||
    amount === null ||
    !isCivilDate(transactionDate)
  ) {
    return { ok: false };
  }

  const { supabase, user } = await getAuthenticatedContext();
  const categoryId = await resolveCategoryId({
    type,
    categoryValue: formData.get("category_id"),
    userId: user.id,
    supabase,
  });

  if (categoryId === undefined) return { ok: false };

  const source = await resolveTransactionSource({
    value: formData.get("source"),
    userId: user.id,
    supabase,
  });

  if (source === undefined) return { ok: false };

  const { error } = await supabase.from("transactions").insert({
    user_id: user.id,
    category_id: categoryId,
    account_id: source.account_id,
    credit_card_id: source.credit_card_id,
    title,
    description: description || null,
    amount,
    type,
    transaction_date: transactionDate,
  });

  if (error) {
    console.error("Failed to create transaction", error);
    return { ok: false };
  }

  refreshTransactionData();
  return { ok: true };
}

export async function updateTransactionAction(
  formData: FormData
): Promise<{ ok: boolean }> {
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
    !isCivilDate(transactionDate)
  ) {
    return { ok: false };
  }

  const { supabase, user } = await getAuthenticatedContext();
  const categoryId = await resolveCategoryId({
    type,
    categoryValue: formData.get("category_id"),
    userId: user.id,
    supabase,
  });

  if (categoryId === undefined) return { ok: false };

  const source = await resolveTransactionSource({
    value: formData.get("source"),
    userId: user.id,
    supabase,
  });

  if (source === undefined) return { ok: false };

  const { count, error } = await supabase
    .from("transactions")
    .update(
      {
        category_id: categoryId,
        invoice_entry: Boolean(
          (source.account_id || source.credit_card_id) &&
          formData.get("invoice_entry") === "on"
        ),
        account_id: source.account_id,
        credit_card_id: source.credit_card_id,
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
    return { ok: false };
  }

  if (count === 0) return { ok: false };

  refreshTransactionData();
  return { ok: true };
}
