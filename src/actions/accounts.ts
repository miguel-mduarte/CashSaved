"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  accountColors,
  accountTypes,
  cardBrands,
  type AccountType,
  type CardBrand,
} from "@/types/account";

function normalizeText(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

function isAccountType(value: string): value is AccountType {
  return accountTypes.includes(value as AccountType);
}

function isCardBrand(value: string): value is CardBrand {
  return cardBrands.includes(value as CardBrand);
}

function isAccountColor(value: string) {
  return accountColors.some((color) => color.value === value);
}

// Saldo pode ser negativo; limites e faturas devem ser >= 0.
function parseMoney(
  value: FormDataEntryValue | null,
  { allowNegative = false }: { allowNegative?: boolean } = {}
) {
  if (typeof value !== "string" || value.trim() === "") {
    return null;
  }

  const amount = Number(value.replace(",", "."));

  if (!Number.isFinite(amount)) {
    return null;
  }

  if (!allowNegative && amount < 0) {
    return null;
  }

  return Number(amount.toFixed(2));
}

function parseDay(value: FormDataEntryValue | null) {
  const text = normalizeText(value);

  if (!text) {
    return undefined;
  }

  const day = Number(text);

  if (!Number.isInteger(day) || day < 1 || day > 31) {
    return null;
  }

  return day;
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

function refreshAccountData() {
  revalidatePath("/dashboard/accounts");
  revalidatePath("/dashboard/transactions");
  revalidatePath("/dashboard");
}

// Garante que o cartão seja vinculado a uma conta do próprio usuário.
async function resolveOwnedAccountId({
  value,
  userId,
  supabase,
}: {
  value: FormDataEntryValue | null;
  userId: string;
  supabase: Awaited<ReturnType<typeof createClient>>;
}) {
  const accountId = normalizeText(value);

  if (!isUuid(accountId)) {
    return undefined;
  }

  const { data, error } = await supabase
    .from("accounts")
    .select("id")
    .eq("id", accountId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) {
    return undefined;
  }

  return data.id;
}

// =========================================
// CONTAS BANCÁRIAS
// =========================================

export async function createAccount(formData: FormData) {
  const name = normalizeText(formData.get("name"));
  const bank = normalizeText(formData.get("bank"));
  const type = normalizeText(formData.get("type"));
  const color = normalizeText(formData.get("color"));
  const initialBalance = parseMoney(formData.get("initial_balance"), {
    allowNegative: true,
  });

  if (
    !name ||
    name.length > 80 ||
    !isAccountType(type) ||
    !isAccountColor(color) ||
    initialBalance === null
  ) {
    redirect("/dashboard/accounts?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const { error } = await supabase.from("accounts").insert({
    user_id: user.id,
    name,
    bank: bank || null,
    type,
    initial_balance: initialBalance,
    color,
  });

  if (error) {
    console.error("Failed to create account", error);
    redirect("/dashboard/accounts?status=error");
  }

  refreshAccountData();
  redirect("/dashboard/accounts?status=account-created");
}

export async function updateAccount(formData: FormData) {
  const id = normalizeText(formData.get("id"));
  const name = normalizeText(formData.get("name"));
  const bank = normalizeText(formData.get("bank"));
  const type = normalizeText(formData.get("type"));
  const color = normalizeText(formData.get("color"));
  const initialBalance = parseMoney(formData.get("initial_balance"), {
    allowNegative: true,
  });

  if (
    !isUuid(id) ||
    !name ||
    name.length > 80 ||
    !isAccountType(type) ||
    !isAccountColor(color) ||
    initialBalance === null
  ) {
    redirect("/dashboard/accounts?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const { count, error } = await supabase
    .from("accounts")
    .update(
      {
        name,
        bank: bank || null,
        type,
        initial_balance: initialBalance,
        color,
      },
      { count: "exact" }
    )
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    console.error("Failed to update account", error);
    redirect("/dashboard/accounts?status=error");
  }

  if (count === 0) {
    redirect("/dashboard/accounts?status=not-found");
  }

  refreshAccountData();
  redirect("/dashboard/accounts?status=account-updated");
}

export async function deleteAccount(formData: FormData) {
  const id = normalizeText(formData.get("id"));

  if (!isUuid(id)) {
    redirect("/dashboard/accounts?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const { count, error } = await supabase
    .from("accounts")
    .delete({ count: "exact" })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    console.error("Failed to delete account", error);
    redirect("/dashboard/accounts?status=error");
  }

  if (count === 0) {
    redirect("/dashboard/accounts?status=not-found");
  }

  refreshAccountData();
  redirect("/dashboard/accounts?status=account-deleted");
}

// =========================================
// CARTÕES DE CRÉDITO
// =========================================

export async function createCreditCard(formData: FormData) {
  const name = normalizeText(formData.get("name"));
  const bank = normalizeText(formData.get("bank"));
  const brand = normalizeText(formData.get("brand"));
  const color = normalizeText(formData.get("color"));
  const creditLimit = parseMoney(formData.get("credit_limit"));
  const usedAmount = parseMoney(formData.get("used_amount"));
  const closingDay = parseDay(formData.get("closing_day"));
  const dueDay = parseDay(formData.get("due_day"));

  if (
    !name ||
    name.length > 80 ||
    !isCardBrand(brand) ||
    !isAccountColor(color) ||
    creditLimit === null ||
    usedAmount === null ||
    closingDay === null ||
    dueDay === null
  ) {
    redirect("/dashboard/accounts?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const accountId = await resolveOwnedAccountId({
    value: formData.get("account_id"),
    userId: user.id,
    supabase,
  });

  if (!accountId) {
    redirect("/dashboard/accounts?status=invalid");
  }

  const { error } = await supabase.from("credit_cards").insert({
    user_id: user.id,
    account_id: accountId,
    name,
    bank: bank || null,
    brand,
    credit_limit: creditLimit,
    used_amount: usedAmount,
    closing_day: closingDay ?? null,
    due_day: dueDay ?? null,
    color,
  });

  if (error) {
    console.error("Failed to create credit card", error);
    redirect("/dashboard/accounts?status=error");
  }

  refreshAccountData();
  redirect("/dashboard/accounts?status=card-created");
}

export async function updateCreditCard(formData: FormData) {
  const id = normalizeText(formData.get("id"));
  const name = normalizeText(formData.get("name"));
  const bank = normalizeText(formData.get("bank"));
  const brand = normalizeText(formData.get("brand"));
  const color = normalizeText(formData.get("color"));
  const creditLimit = parseMoney(formData.get("credit_limit"));
  const usedAmount = parseMoney(formData.get("used_amount"));
  const closingDay = parseDay(formData.get("closing_day"));
  const dueDay = parseDay(formData.get("due_day"));

  if (
    !isUuid(id) ||
    !name ||
    name.length > 80 ||
    !isCardBrand(brand) ||
    !isAccountColor(color) ||
    creditLimit === null ||
    usedAmount === null ||
    closingDay === null ||
    dueDay === null
  ) {
    redirect("/dashboard/accounts?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const accountId = await resolveOwnedAccountId({
    value: formData.get("account_id"),
    userId: user.id,
    supabase,
  });

  if (!accountId) {
    redirect("/dashboard/accounts?status=invalid");
  }

  const { count, error } = await supabase
    .from("credit_cards")
    .update(
      {
        account_id: accountId,
        name,
        bank: bank || null,
        brand,
        credit_limit: creditLimit,
        used_amount: usedAmount,
        closing_day: closingDay ?? null,
        due_day: dueDay ?? null,
        color,
      },
      { count: "exact" }
    )
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    console.error("Failed to update credit card", error);
    redirect("/dashboard/accounts?status=error");
  }

  if (count === 0) {
    redirect("/dashboard/accounts?status=not-found");
  }

  refreshAccountData();
  redirect("/dashboard/accounts?status=card-updated");
}

export async function deleteCreditCard(formData: FormData) {
  const id = normalizeText(formData.get("id"));

  if (!isUuid(id)) {
    redirect("/dashboard/accounts?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const { count, error } = await supabase
    .from("credit_cards")
    .delete({ count: "exact" })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    console.error("Failed to delete credit card", error);
    redirect("/dashboard/accounts?status=error");
  }

  if (count === 0) {
    redirect("/dashboard/accounts?status=not-found");
  }

  refreshAccountData();
  redirect("/dashboard/accounts?status=card-deleted");
}
