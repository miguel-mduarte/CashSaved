"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { transactionTypes, type TransactionType } from "@/types/transaction";

const MAX_ROWS = 5000;

function isUuid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value
    )
  );
}

function isValidDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  return !Number.isNaN(new Date(`${value}T00:00:00.000Z`).getTime());
}

function isTransactionType(value: unknown): value is TransactionType {
  return (
    typeof value === "string" &&
    transactionTypes.includes(value as TransactionType)
  );
}

type ParsedRow = {
  date: string;
  title: string;
  amount: number;
  type: TransactionType;
  category_id: string | null;
  external_id: string | null;
};

function parseRows(payload: unknown): ParsedRow[] | null {
  if (!Array.isArray(payload) || payload.length === 0) {
    return null;
  }

  const rows: ParsedRow[] = [];

  for (const entry of payload) {
    if (typeof entry !== "object" || entry === null) {
      continue;
    }

    const record = entry as Record<string, unknown>;
    const amount = Number(record.amount);

    if (
      !isValidDate(record.date) ||
      !isTransactionType(record.type) ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      continue;
    }

    const categoryId = record.category_id;

    if (categoryId !== null && categoryId !== undefined && !isUuid(categoryId)) {
      continue;
    }

    const title =
      typeof record.description === "string" && record.description.trim()
        ? record.description.trim().slice(0, 200)
        : "Importado";

    const externalId =
      typeof record.external_id === "string" && record.external_id.trim()
        ? record.external_id.trim()
        : null;

    rows.push({
      date: record.date as string,
      title,
      amount: Number(amount.toFixed(2)),
      type: record.type as TransactionType,
      category_id: typeof categoryId === "string" ? categoryId : null,
      external_id: externalId,
    });
  }

  return rows.length > 0 ? rows : null;
}

async function resolveSource(
  raw: FormDataEntryValue | null,
  userId: string,
  supabase: Awaited<ReturnType<typeof createClient>>
) {
  const value = typeof raw === "string" ? raw.trim() : "";

  if (!value || value === "none") {
    return { account_id: null, credit_card_id: null };
  }

  const separator = value.indexOf(":");
  const kind = separator === -1 ? "" : value.slice(0, separator);
  const id = separator === -1 ? "" : value.slice(separator + 1);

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

export async function createImportedTransactions(formData: FormData) {
  const payloadRaw = formData.get("transactions");

  let payload: unknown;

  try {
    payload = JSON.parse(typeof payloadRaw === "string" ? payloadRaw : "null");
  } catch {
    redirect("/dashboard/import?status=invalid");
  }

  const rows = parseRows(payload);

  if (!rows || rows.length > MAX_ROWS) {
    redirect("/dashboard/import?status=invalid");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const source = await resolveSource(formData.get("source"), user.id, supabase);

  if (source === undefined) {
    redirect("/dashboard/import?status=invalid");
  }

  // Valida que todas as categorias referenciadas pertencem ao usuário.
  const categoryIds = [
    ...new Set(
      rows
        .map((row) => row.category_id)
        .filter((id): id is string => id !== null)
    ),
  ];

  const ownedCategoryIds = new Set<string>();

  if (categoryIds.length > 0) {
    const { data: ownedCategories } = await supabase
      .from("categories")
      .select("id")
      .eq("user_id", user.id)
      .in("id", categoryIds);

    for (const category of ownedCategories ?? []) {
      ownedCategoryIds.add(category.id as string);
    }
  }

  // Detecta e pula duplicatas por external_id (OFX/PDF com ID de operação).
  const externalIds = rows
    .map((r) => r.external_id)
    .filter((id): id is string => id !== null);

  const existingExternalIds = new Set<string>();

  if (externalIds.length > 0) {
    const { data: existing } = await supabase
      .from("transactions")
      .select("external_id")
      .eq("user_id", user.id)
      .in("external_id", externalIds);

    for (const row of existing ?? []) {
      if (row.external_id) existingExternalIds.add(row.external_id as string);
    }
  }

  const uniqueRows = rows.filter(
    (row) => !row.external_id || !existingExternalIds.has(row.external_id)
  );
  const skipped = rows.length - uniqueRows.length;

  if (uniqueRows.length === 0) {
    redirect(
      `/dashboard/import?status=duplicates&skipped=${skipped}`
    );
  }

  const records = uniqueRows.map((row) => ({
    user_id: user.id,
    category_id:
      row.category_id && ownedCategoryIds.has(row.category_id)
        ? row.category_id
        : null,
    account_id: source.account_id,
    credit_card_id: source.credit_card_id,
    title: row.title,
    description: null,
    amount: row.amount,
    type: row.type,
    transaction_date: row.date,
    external_id: row.external_id,
  }));

  const { error } = await supabase.from("transactions").insert(records);

  if (error) {
    console.error("Failed to import transactions", error);
    redirect("/dashboard/import?status=error");
  }

  revalidatePath("/dashboard/transactions");
  revalidatePath("/dashboard/accounts");
  revalidatePath("/dashboard");

  const params = new URLSearchParams({
    status: "created",
    count: String(records.length),
  });
  if (skipped > 0) params.set("skipped", String(skipped));
  redirect(`/dashboard/import?${params.toString()}`);
}
