"use server";
import { isCivilDate } from "@/lib/civil-date";
import { positiveMoney } from "@/lib/money";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { transactionTypes, type TransactionType } from "@/types/transaction";

import { MAX_ROWS, fitsAction, TOO_LARGE } from "@/lib/imports/limits";
import { reviewRows, type Conflict } from "@/lib/imports/review";
export type ImportConflict = Conflict;

function isUuid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  );
}

function isTransactionType(value: unknown): value is TransactionType {
  return (
    typeof value === "string" &&
    transactionTypes.includes(value as TransactionType)
  );
}

type ParsedRow = {
  key: string;
  date: string;
  title: string;
  amount: number;
  type: TransactionType;
  category_id: string | null;
  external_id: string | null;
};

function parseRows(payload: unknown): ParsedRow[] | null {
  if (
    !Array.isArray(payload) ||
    payload.length === 0 ||
    payload.length > MAX_ROWS
  ) {
    return null;
  }

  const rows: ParsedRow[] = [];

  for (const entry of payload) {
    if (typeof entry !== "object" || entry === null) {
      continue;
    }

    const record = entry as Record<string, unknown>;
    const amount = positiveMoney(record.amount);

    if (
      !isCivilDate(record.date) ||
      !isTransactionType(record.type) ||
      amount === null
    ) {
      continue;
    }

    const categoryId = record.category_id;

    if (
      categoryId !== null &&
      categoryId !== undefined &&
      !isUuid(categoryId)
    ) {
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

    const key =
      typeof record.key === "string" && record.key
        ? record.key
        : `${rows.length}`;

    rows.push({
      key,
      date: record.date,
      title,
      amount,
      type: record.type as TransactionType,
      category_id: typeof categoryId === "string" ? categoryId : null,
      external_id: externalId,
    });
  }

  return rows.length === payload.length ? rows : null;
}

async function resolveSource(
  raw: FormDataEntryValue | null,
  userId: string,
  supabase: Awaited<ReturnType<typeof createClient>>,
) {
  const value = typeof raw === "string" ? raw.trim() : "";

  if (!value || value === "none") {
    return undefined;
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

async function categoryError(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  rows: ParsedRow[],
) {
  const ids = [
    ...new Set(
      rows.flatMap((row) => (row.category_id ? [row.category_id] : [])),
    ),
  ];
  const types = new Map<string, string>();
  // Limitar o tamanho da URL do PostgREST.
  for (let i = 0; i < ids.length; i += 100) {
    const { data, error } = await supabase
      .from("categories")
      .select("id,type")
      .eq("user_id", userId)
      .in("id", ids.slice(i, i + 100));
    if (error || !data)
      return "Falha ao conferir as categorias. Tente novamente.";
    for (const category of data) types.set(category.id, category.type);
  }
  const index = rows.findIndex(
    (row) =>
      row.category_id !== null && types.get(row.category_id) !== row.type,
  );
  return index < 0
    ? null
    : `Movimento ${index + 1} da revisão com categoria indisponível ou incompatível. Escolha outra categoria ou remova o vínculo.`;
}

function records(
  rows: ParsedRow[],
  source: NonNullable<Awaited<ReturnType<typeof resolveSource>>>,
) {
  return rows.map(({ date, ...row }) => ({
    ...row,
    transaction_date: date,
    ...source,
  }));
}

type Review =
  | { ok: false; message?: string }
  | { ok: true; revision: string; conflicts: Conflict[] };

export async function analyzeImportConflicts(
  formData: FormData,
): Promise<Review> {
  if (!(await fitsAction(formData))) return { ok: false, message: TOO_LARGE };
  const payloadRaw = formData.get("transactions");

  let payload: unknown;
  try {
    payload = JSON.parse(typeof payloadRaw === "string" ? payloadRaw : "null");
  } catch {
    return { ok: false };
  }

  const rows = parseRows(payload);
  if (!rows) {
    return { ok: false };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false };
  }

  const source = await resolveSource(formData.get("source"), user.id, supabase);
  if (source === undefined) {
    return { ok: false, message: "Selecione uma conta ou cartão disponível." };
  }

  const message = await categoryError(supabase, user.id, rows);
  if (message) return { ok: false, message };

  const { data, error } = await supabase.rpc("review_import", {
    p_rows: records(rows, source),
  });
  if (error || !data?.revision || !Array.isArray(data.matches))
    return { ok: false };
  const result = reviewRows(rows, data.matches, String(formData.get("source")));
  if (!result.conflicts) return { ok: false, message: result.message };
  return { ok: true, revision: data.revision, conflicts: result.conflicts };
}

export async function createImportedTransactions(formData: FormData) {
  if (!(await fitsAction(formData))) return { message: TOO_LARGE };
  const payloadRaw = formData.get("transactions");

  let payload: unknown;

  try {
    payload = JSON.parse(typeof payloadRaw === "string" ? payloadRaw : "null");
  } catch {
    redirect("/dashboard/import?status=invalid");
  }

  const rows = parseRows(payload);

  if (!rows) {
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
    return { message: "Selecione uma conta ou cartão disponível." };
  }

  const message = await categoryError(supabase, user.id, rows);
  if (message) return { message };

  const request = formData.get("request");
  const revision = formData.get("revision");
  if (
    !isUuid(request) ||
    typeof revision !== "string" ||
    !/^[a-f0-9]{64}$/.test(revision) ||
    new Set(rows.map((row) => row.key)).size !== rows.length
  )
    redirect("/dashboard/import?status=invalid");
  const input = records(rows, source);
  let choices: unknown;
  try {
    choices = JSON.parse(String(formData.get("choices")));
  } catch {
    return { message: "Revise as decisões." };
  }
  if (!Array.isArray(choices) || choices.length !== rows.length)
    return { message: "Revise as decisões." };
  const selected = new Set<string>();
  const batch = [];
  for (const [i, choice] of choices.entries()) {
    const row = input[i];
    if (choice === "auto" || choice === "skip" || choice === "add") {
      batch.push({ ...row, decision: choice });
    } else if (
      isUuid(choice?.id) &&
      typeof choice.version === "string" &&
      !selected.has(choice.id) &&
      !row.external_id
    ) {
      selected.add(choice.id);
      batch.push({
        ...row,
        decision: "replace",
        replace_id: choice.id,
        replace_version: choice.version,
      });
    } else
      return {
        message:
          "Cada lançamento só pode ser substituído uma vez. Revise as escolhas.",
      };
  }
  const { data: saved, error } = await supabase.rpc("confirm_import", {
    p_rows: batch,
    p_request: request,
    p_revision: revision,
  });
  if (error?.code === "23503" || error?.code === "22023") {
    return {
      message:
        "Confira o destino, as categorias e as datas antes de tentar novamente.",
    };
  }
  if (error?.code === "P0001") redirect("/dashboard/import?status=stale");
  if (error || typeof saved !== "number")
    return {
      message:
        "Confirmação indisponível. Recarregue a página para consultar o recibo antes de reenviar.",
    };
  const skipped = rows.length - saved;
  if (!saved)
    redirect(`/dashboard/import?status=duplicates&skipped=${skipped}`);

  revalidatePath("/dashboard/transactions");
  revalidatePath("/dashboard/accounts");
  revalidatePath("/dashboard/simulator");
  revalidatePath("/dashboard/forecast");
  revalidatePath("/dashboard");

  const params = new URLSearchParams({
    status: "created",
    count: String(saved),
  });
  if (skipped > 0) params.set("skipped", String(skipped));
  redirect(`/dashboard/import?${params.toString()}`);
}
