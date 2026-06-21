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

// Chave de conteúdo para detectar duplicatas em CSV (sem external_id):
// mesma data, valor, tipo e título. O destino (conta/cartão) é filtrado à parte.
function contentKey(
  date: string,
  amount: number | string,
  type: string,
  title: string
): string {
  return [date, Number(amount).toFixed(2), type, title.trim().toLowerCase()].join(
    "|"
  );
}

// Chave "frouxa" para conflito com lançamentos manuais: só data + valor + tipo.
// Ignora o título porque o usuário pode tê-lo digitado diferente/simplificado.
function looseKey(date: string, amount: number | string, type: string): string {
  return [date, Number(amount).toFixed(2), type].join("|");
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

    const key =
      typeof record.key === "string" && record.key
        ? record.key
        : `${rows.length}`;

    rows.push({
      key,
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

type ExistingMatch = {
  id: string;
  title: string;
  date: string;
  amount: number;
  type: string;
};

// Carrega as transações já existentes na mesma conta/cartão e janela de datas
// do extrato, indexadas por chave exata (re-import) e frouxa (conflito manual).
async function loadExistingForImport(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  source: { account_id: string | null; credit_card_id: string | null },
  contentRows: ParsedRow[]
) {
  const exactKeys = new Set<string>();
  const looseMatches = new Map<string, ExistingMatch>();

  if (contentRows.length === 0) {
    return { exactKeys, looseMatches };
  }

  const dates = contentRows.map((row) => row.date).sort();

  let query = supabase
    .from("transactions")
    .select("id, transaction_date, amount, type, title")
    .eq("user_id", userId)
    .gte("transaction_date", dates[0])
    .lte("transaction_date", dates[dates.length - 1]);

  query = source.account_id
    ? query.eq("account_id", source.account_id)
    : query.is("account_id", null);
  query = source.credit_card_id
    ? query.eq("credit_card_id", source.credit_card_id)
    : query.is("credit_card_id", null);

  const { data } = await query;

  for (const row of data ?? []) {
    const date = row.transaction_date as string;
    const amount = row.amount as number | string;
    const type = row.type as string;
    const title = row.title as string;

    exactKeys.add(contentKey(date, amount, type, title));

    const lk = looseKey(date, amount, type);
    if (!looseMatches.has(lk)) {
      looseMatches.set(lk, {
        id: row.id as string,
        title,
        date,
        amount: Number(amount),
        type,
      });
    }
  }

  return { exactKeys, looseMatches };
}

export type ImportConflict = {
  key: string;
  imported: {
    date: string;
    amount: number;
    type: TransactionType;
    title: string;
  };
  existing: ExistingMatch;
};

// Read-only: detecta transações importadas que batem (data + valor) com um
// lançamento já existente de título diferente — provável duplicata de algo
// criado manualmente. Re-imports exatos NÃO entram aqui (são auto-pulados).
export async function analyzeImportConflicts(
  formData: FormData
): Promise<{ ok: boolean; conflicts: ImportConflict[] }> {
  const payloadRaw = formData.get("transactions");

  let payload: unknown;
  try {
    payload = JSON.parse(typeof payloadRaw === "string" ? payloadRaw : "null");
  } catch {
    return { ok: false, conflicts: [] };
  }

  const rows = parseRows(payload);
  if (!rows || rows.length > MAX_ROWS) {
    return { ok: false, conflicts: [] };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, conflicts: [] };
  }

  const source = await resolveSource(formData.get("source"), user.id, supabase);
  if (source === undefined) {
    return { ok: false, conflicts: [] };
  }

  const contentRows = rows.filter((row) => !row.external_id);
  const { exactKeys, looseMatches } = await loadExistingForImport(
    supabase,
    user.id,
    source,
    contentRows
  );

  const conflicts: ImportConflict[] = [];

  for (const row of contentRows) {
    // Re-import idêntico: tratado em silêncio na importação, não pergunta.
    if (exactKeys.has(contentKey(row.date, row.amount, row.type, row.title))) {
      continue;
    }

    const match = looseMatches.get(looseKey(row.date, row.amount, row.type));
    if (match) {
      conflicts.push({
        key: row.key,
        imported: {
          date: row.date,
          amount: row.amount,
          type: row.type,
          title: row.title,
        },
        existing: match,
      });
    }
  }

  return { ok: true, conflicts };
}

// Decisões do usuário por linha em conflito: "skip" mantém o existente,
// "replace" apaga o existente e insere o importado.
function parseResolutions(
  raw: FormDataEntryValue | null
): Record<string, "skip" | "replace"> {
  if (typeof raw !== "string" || !raw) {
    return {};
  }

  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      return {};
    }

    const out: Record<string, "skip" | "replace"> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (value === "skip" || value === "replace") {
        out[key] = value;
      }
    }
    return out;
  } catch {
    return {};
  }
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

  // --- Deduplicação ---
  // 1) external_id (OFX/PDF): autoritativo. Pula se já existe no banco ou se
  //    repete dentro do próprio lote (evita violar o índice único e quebrar).
  // 2) Conteúdo exato (CSV): re-import idêntico (data+valor+tipo+título) → pula.
  // 3) Conflito frouxo (data+valor+tipo, título diferente): provável duplicata
  //    de um lançamento manual → resolvido pelas decisões do usuário.
  const resolutions = parseResolutions(formData.get("resolutions"));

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

  const contentRows = rows.filter((row) => !row.external_id);
  const { exactKeys, looseMatches } = await loadExistingForImport(
    supabase,
    user.id,
    source,
    contentRows
  );

  const seenExternalIds = new Set<string>();
  const replaceIds = new Set<string>();

  const uniqueRows = rows.filter((row) => {
    if (row.external_id) {
      if (
        existingExternalIds.has(row.external_id) ||
        seenExternalIds.has(row.external_id)
      ) {
        return false;
      }
      seenExternalIds.add(row.external_id);
      return true;
    }

    // Re-import idêntico → pula silenciosamente.
    if (exactKeys.has(contentKey(row.date, row.amount, row.type, row.title))) {
      return false;
    }

    // Conflito com lançamento manual → decisão do usuário (default: manter).
    const match = looseMatches.get(looseKey(row.date, row.amount, row.type));
    if (match) {
      if (resolutions[row.key] === "replace") {
        replaceIds.add(match.id);
        return true;
      }
      return false;
    }

    return true;
  });
  const skipped = rows.length - uniqueRows.length;

  if (uniqueRows.length === 0) {
    redirect(`/dashboard/import?status=duplicates&skipped=${skipped}`);
  }

  // "Substituir": remove os lançamentos existentes escolhidos pelo usuário.
  if (replaceIds.size > 0) {
    const { error: replaceError } = await supabase
      .from("transactions")
      .delete()
      .eq("user_id", user.id)
      .in("id", [...replaceIds]);

    if (replaceError) {
      console.error("Failed to replace transactions", replaceError);
      redirect("/dashboard/import?status=error");
    }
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
