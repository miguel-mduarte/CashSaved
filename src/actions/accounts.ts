"use server";
import { businessDay, isCivilDate } from "@/lib/civil-date";
import { parseMoney } from "@/lib/money";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  accountColors,
  accountTypeLabels,
  accountTypes,
  cardBrands,
  type Account,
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
  revalidatePath("/dashboard/simulator");
  revalidatePath("/dashboard/forecast");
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
  const alias = normalizeText(formData.get("name"));
  const bank = normalizeText(formData.get("bank"));
  const type = normalizeText(formData.get("type"));
  const color = normalizeText(formData.get("color"));
  const opening_date = formData.get("opening_date");
  const initialBalance = parseMoney(formData.get("initial_balance"), {
    allowNegative: true,
  });

  // name = apelido quando fornecido; caso contrário deriva do banco ou tipo.
  const name =
    alias || bank || (isAccountType(type) ? accountTypeLabels[type] : "");

  if (
    !name ||
    name.length > 80 ||
    !isAccountType(type) ||
    !isAccountColor(color) ||
    formData.get("confirmed") !== "on" ||
    !isCivilDate(opening_date) ||
    opening_date > businessDay() ||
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
    opening_date,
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
  const alias = normalizeText(formData.get("name"));
  const bank = normalizeText(formData.get("bank"));
  const type = normalizeText(formData.get("type"));
  const color = normalizeText(formData.get("color"));
  const opening_date = formData.get("opening_date");
  const initialBalance = parseMoney(formData.get("initial_balance"), {
    allowNegative: true,
  });

  const name =
    alias || bank || (isAccountType(type) ? accountTypeLabels[type] : "");

  if (
    !isUuid(id) ||
    !name ||
    name.length > 80 ||
    !isAccountType(type) ||
    !isAccountColor(color) ||
    formData.get("confirmed") !== "on" ||
    !isCivilDate(opening_date) ||
    opening_date > businessDay() ||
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
        opening_date,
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
  const alias = normalizeText(formData.get("name"));
  const bank = normalizeText(formData.get("bank"));
  const brand = normalizeText(formData.get("brand"));
  const color = normalizeText(formData.get("color"));
  const creditLimit = parseMoney(formData.get("credit_limit"));
  const usedAmount = parseMoney(formData.get("used_amount"));
  const closingDay = parseDay(formData.get("closing_day"));
  const dueDay = parseDay(formData.get("due_day"));

  const name = alias || bank || "Cartão";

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
  const alias = normalizeText(formData.get("name"));
  const bank = normalizeText(formData.get("bank"));
  const brand = normalizeText(formData.get("brand"));
  const color = normalizeText(formData.get("color"));
  const creditLimit = parseMoney(formData.get("credit_limit"));
  const usedAmount = parseMoney(formData.get("used_amount"));
  const closingDay = parseDay(formData.get("closing_day"));
  const dueDay = parseDay(formData.get("due_day"));

  const name = alias || bank || "Cartão";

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

export async function bulkDeleteAccounts(formData: FormData) {
  const ids = formData.getAll("ids").map(String).filter(isUuid);

  if (ids.length === 0) {
    redirect("/dashboard/accounts?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const { error } = await supabase
    .from("accounts")
    .delete()
    .in("id", ids)
    .eq("user_id", user.id);

  if (error) {
    console.error("Failed to bulk delete accounts", error);
    redirect("/dashboard/accounts?status=error");
  }

  refreshAccountData();
  redirect("/dashboard/accounts?status=bulk-deleted");
}

export async function bulkDeleteCreditCards(formData: FormData) {
  const ids = formData.getAll("ids").map(String).filter(isUuid);

  if (ids.length === 0) {
    redirect("/dashboard/accounts?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const { error } = await supabase
    .from("credit_cards")
    .delete()
    .in("id", ids)
    .eq("user_id", user.id);

  if (error) {
    console.error("Failed to bulk delete credit cards", error);
    redirect("/dashboard/accounts?status=error");
  }

  refreshAccountData();
  redirect("/dashboard/accounts?status=bulk-deleted");
}

export type CreateAccountResult =
  { ok: true; account: Account } | { ok: false };

// Cria uma conta e devolve o registro, sem redirect — usada no fluxo de
// importação para criar a conta sugerida sem perder o estado da revisão.
export async function createAccountForImport(
  formData: FormData
): Promise<CreateAccountResult> {
  const alias = normalizeText(formData.get("name"));
  const bank = normalizeText(formData.get("bank"));
  const type = normalizeText(formData.get("type"));
  const color = normalizeText(formData.get("color"));
  const opening_date = formData.get("opening_date");
  const initialBalance = parseMoney(formData.get("initial_balance"), {
    allowNegative: true,
  });

  const name =
    alias || bank || (isAccountType(type) ? accountTypeLabels[type] : "");

  if (
    !name ||
    name.length > 80 ||
    !isAccountType(type) ||
    !isAccountColor(color) ||
    formData.get("confirmed") !== "on" ||
    !isCivilDate(opening_date) ||
    opening_date > businessDay() ||
    initialBalance === null
  ) {
    return { ok: false };
  }

  const { supabase, user } = await getAuthenticatedContext();
  const { data, error } = await supabase
    .from("accounts")
    .insert({
      user_id: user.id,
      name,
      bank: bank || null,
      type,
      opening_date,
      initial_balance: initialBalance,
      color,
    })
    .select(
      "id, user_id, name, bank, type, opening_date, initial_balance, color, created_at, updated_at"
    )
    .single();

  if (error || !data) {
    console.error("Failed to create account from import", error);
    return { ok: false };
  }

  refreshAccountData();

  return { ok: true, account: data as Account };
}

// =========================================
// OTIMISTAS — SEM REDIRECT
// =========================================

export async function deleteAccountById(id: string): Promise<{ ok: boolean }> {
  if (!isUuid(id)) return { ok: false };
  const { supabase, user } = await getAuthenticatedContext();
  const { count, error } = await supabase
    .from("accounts")
    .delete({ count: "exact" })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error || !count) return { ok: false };
  refreshAccountData();
  return { ok: true };
}

export async function bulkDeleteAccountsByIds(
  ids: string[]
): Promise<{ ok: boolean }> {
  const validIds = ids.filter(isUuid);
  if (!validIds.length) return { ok: false };
  const { supabase, user } = await getAuthenticatedContext();
  const { error } = await supabase
    .from("accounts")
    .delete()
    .in("id", validIds)
    .eq("user_id", user.id);
  if (error) return { ok: false };
  refreshAccountData();
  return { ok: true };
}

export async function updateAccountAction(
  formData: FormData
): Promise<{ ok: boolean }> {
  const id = normalizeText(formData.get("id"));
  const alias = normalizeText(formData.get("name"));
  const bank = normalizeText(formData.get("bank"));
  const type = normalizeText(formData.get("type"));
  const color = normalizeText(formData.get("color"));
  const opening_date = formData.get("opening_date");
  const initialBalance = parseMoney(formData.get("initial_balance"), {
    allowNegative: true,
  });

  const name =
    alias || bank || (isAccountType(type) ? accountTypeLabels[type] : "");

  if (
    !isUuid(id) ||
    !name ||
    name.length > 80 ||
    !isAccountType(type) ||
    !isAccountColor(color) ||
    formData.get("confirmed") !== "on" ||
    !isCivilDate(opening_date) ||
    opening_date > businessDay() ||
    initialBalance === null
  ) {
    return { ok: false };
  }

  const { supabase, user } = await getAuthenticatedContext();
  const { count, error } = await supabase
    .from("accounts")
    .update(
      {
        name,
        bank: bank || null,
        type,
        opening_date,
        initial_balance: initialBalance,
        color,
      },
      { count: "exact" }
    )
    .eq("id", id)
    .eq("user_id", user.id);

  if (error || !count) return { ok: false };
  refreshAccountData();
  return { ok: true };
}

export async function deleteCreditCardById(
  id: string
): Promise<{ ok: boolean }> {
  if (!isUuid(id)) return { ok: false };
  const { supabase, user } = await getAuthenticatedContext();
  const { count, error } = await supabase
    .from("credit_cards")
    .delete({ count: "exact" })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error || !count) return { ok: false };
  refreshAccountData();
  return { ok: true };
}

export async function bulkDeleteCreditCardsByIds(
  ids: string[]
): Promise<{ ok: boolean }> {
  const validIds = ids.filter(isUuid);
  if (!validIds.length) return { ok: false };
  const { supabase, user } = await getAuthenticatedContext();
  const { error } = await supabase
    .from("credit_cards")
    .delete()
    .in("id", validIds)
    .eq("user_id", user.id);
  if (error) return { ok: false };
  refreshAccountData();
  return { ok: true };
}

export async function updateCreditCardAction(
  formData: FormData
): Promise<{ ok: boolean }> {
  const id = normalizeText(formData.get("id"));
  const alias = normalizeText(formData.get("name"));
  const bank = normalizeText(formData.get("bank"));
  const brand = normalizeText(formData.get("brand"));
  const color = normalizeText(formData.get("color"));
  const creditLimit = parseMoney(formData.get("credit_limit"));
  const usedAmount = parseMoney(formData.get("used_amount"));
  const closingDay = parseDay(formData.get("closing_day"));
  const dueDay = parseDay(formData.get("due_day"));

  const name = alias || bank || "Cartão";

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
    return { ok: false };
  }

  const { supabase, user } = await getAuthenticatedContext();
  const accountId = await resolveOwnedAccountId({
    value: formData.get("account_id"),
    userId: user.id,
    supabase,
  });

  if (!accountId) return { ok: false };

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

  if (error || !count) return { ok: false };
  refreshAccountData();
  return { ok: true };
}
