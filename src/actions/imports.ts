"use server";
import { isCivilDate } from "@/lib/civil-date";
import { positiveMoney } from "@/lib/money";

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
  if (!Array.isArray(payload) || payload.length === 0 || payload.length > MAX_ROWS) {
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
  supabase: Awaited<ReturnType<typeof createClient>>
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

type ExistingMatch = {
  version: string;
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
    .select("id, updated_at, transaction_date, amount, type, title")
    .eq("user_id", userId)
    .gte("transaction_date", dates[0])
    .lte("transaction_date", dates[dates.length - 1]);

  query = source.account_id
    ? query.eq("account_id", source.account_id)
    : query.is("account_id", null);
  query = source.credit_card_id
    ? query.eq("credit_card_id", source.credit_card_id)
    : query.is("credit_card_id", null);

  // A API pode truncar a janela. Percorra as páginas antes de decidir substituições.
  const pageSize = 500;
  const ordered = query.order("id");
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await ordered.range(offset, offset + pageSize - 1);
    if (error || !data) return null;

    for (const row of data) {
      const date = row.transaction_date as string;
      const amount = row.amount as number | string;
      const type = row.type as string;
      const title = row.title as string;

      exactKeys.add(contentKey(date, amount, type, title));

      const lk = looseKey(date, amount, type);
      if (!looseMatches.has(lk)) {
        looseMatches.set(lk, {
          id: row.id as string,
          version: row.updated_at as string,
          title,
          date,
          amount: Number(amount),
          type,
        });
      }
    }
    if (data.length < pageSize) break;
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

async function categoryError(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  rows: ParsedRow[]
) {
  const ids = [...new Set(rows.flatMap(row => row.category_id ? [row.category_id] : []))];
  const types = new Map<string, string>();
  // Limitar o tamanho da URL do PostgREST.
  for (let i = 0; i < ids.length; i += 100) {
    const { data, error } = await supabase.from("categories")
      .select("id,type").eq("user_id", userId).in("id", ids.slice(i, i + 100));
    if (error || !data) return "Falha ao conferir as categorias. Tente novamente.";
    for (const category of data) types.set(category.id, category.type);
  }
  const index = rows.findIndex(row => row.category_id !== null && types.get(row.category_id) !== row.type);
  return index < 0 ? null : `Movimento ${index + 1} da revisão com categoria indisponível ou incompatível. Escolha outra categoria ou remova o vínculo.`;
}

// Read-only: detecta transações importadas que batem (data + valor) com um
// lançamento já existente de título diferente — provável duplicata de algo
// criado manualmente. Re-imports exatos NÃO entram aqui (são auto-pulados).
export async function analyzeImportConflicts(
  formData: FormData
): Promise<{ ok: boolean; conflicts: ImportConflict[]; message?: string }> {
  const payloadRaw = formData.get("transactions");

  let payload: unknown;
  try {
    payload = JSON.parse(typeof payloadRaw === "string" ? payloadRaw : "null");
  } catch {
    return { ok: false, conflicts: [] };
  }

  const rows = parseRows(payload);
  if (!rows) {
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
    return { ok: false, conflicts: [], message: "Selecione uma conta ou cartão disponível." };
  }

  const message = await categoryError(supabase, user.id, rows);
  if (message) return { ok: false, conflicts: [], message };

  const contentRows = rows.filter((row) => !row.external_id);
  const existing = await loadExistingForImport(
    supabase,
    user.id,
    source,
    contentRows
  );

  if (!existing) return { ok: false, conflicts: [] };
  const { exactKeys, looseMatches } = existing;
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

// A confirmação identifica a versão vista na revisão. Clientes antigos devem revisar de novo.
function parseReplacements(raw: FormDataEntryValue | null) {
  const approved = new Map<string, { id: string; version: string }>();
  if (raw === null) return approved;
  if (typeof raw !== "string") return null;
  try {
    const items: unknown = JSON.parse(raw);
    if (!Array.isArray(items) || items.length > MAX_ROWS) return null;
    for (const item of items) {
      if (typeof item?.key !== "string" || !isUuid(item.id) ||
          typeof item.version !== "string" || approved.has(item.key)) return null;
      approved.set(item.key, { id: item.id, version: item.version });
    }
    return approved;
  } catch {
    return null;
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

  const approved = parseReplacements(formData.get("replacements"));
  if (!approved || formData.has("resolutions") || new Set(rows.map(r => r.key)).size !== rows.length) {
    redirect("/dashboard/import?status=invalid");
  }
  const existing = await loadExistingForImport(
    supabase, user.id, source, rows.filter(row => !row.external_id)
  );
  if (!existing) redirect("/dashboard/import?status=error");

  const seenExternalIds = new Set<string>();
  const records = [];
  for (const row of rows) {
    const decision = approved.get(row.key);
    if (row.external_id) {
      if (seenExternalIds.has(row.external_id)) continue;
      seenExternalIds.add(row.external_id);
    } else {
      const match = existing.looseMatches.get(looseKey(row.date, row.amount, row.type));
      if (decision && (match?.id !== decision.id || match.version !== decision.version)) {
        redirect("/dashboard/import?status=stale");
      }
      if (existing.exactKeys.has(contentKey(row.date, row.amount, row.type, row.title))) continue;
      if (match && !decision) continue;
      approved.delete(row.key);
    }
    records.push({
      replace_id: decision?.id ?? null,
      replace_version: decision?.version ?? null,
      ...source,
      category_id: row.category_id,
      title: row.title,
      amount: row.amount,
      type: row.type,
      transaction_date: row.date,
      external_id: row.external_id,
    });
  }
  if (approved.size) redirect("/dashboard/import?status=stale");
  if (!records.length) redirect(`/dashboard/import?status=duplicates&skipped=${rows.length}`);

  const { data: saved, error } = await supabase.rpc("import_transactions", { p_rows: records });
  if (error?.code === "23503" || error?.code === "22023") {
    return { message: "Confira o destino, as categorias e as datas antes de tentar novamente." };
  }
  if (error?.code === "P0001") redirect("/dashboard/import?status=stale");
  if (error || typeof saved !== "number") redirect("/dashboard/import?status=error");
  const skipped = rows.length - saved;
  if (!saved) redirect(`/dashboard/import?status=duplicates&skipped=${skipped}`);

  revalidatePath("/dashboard/transactions");
  revalidatePath("/dashboard/accounts");
  revalidatePath("/dashboard");

  const params = new URLSearchParams({
    status: "created",
    count: String(saved),
  });
  if (skipped > 0) params.set("skipped", String(skipped));
  redirect(`/dashboard/import?${params.toString()}`);
}
