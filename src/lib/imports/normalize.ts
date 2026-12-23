import { isCivilDate } from "@/lib/civil-date";
import { parseMoney } from "@/lib/money";
import type { ImportedTransaction } from "@/types/import";

export class StatementRowError extends Error {
  constructor(readonly position: number, reason = "Movimento incompleto") {
    super(reason);
  }
}

export class StatementAmountError extends Error {
  constructor(readonly position?: number) {
    super("Valor inválido");
  }
}

function statementAmount(text: string, position?: number) {
  const amount = parseMoney(text, { allowNegative: true });
  if (amount === null) throw new StatementAmountError(position);
  return amount;
}

export function parseBrazilianAmount(raw: string, position?: number) {
  const text = raw.trim();
  if (!/^[+-]?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$/.test(text)) {
    throw new StatementAmountError(position);
  }
  return statementAmount(text.replace(/\./g, ""), position);
}

export function parseDecimalAmount(raw: string, position?: number) {
  if (raw.includes(",")) throw new StatementAmountError(position);
  return statementAmount(raw.trim(), position);
}

export function parseBrazilianCurrency(raw: string, position?: number) {
  const text = raw.trim().replace(/[−–—]/g, "-").replace(/R\$/i, "").replace(/\s/g, "");
  return parseBrazilianAmount(text, position);
}

// "dd/mm/yyyy" -> "yyyy-mm-dd"
export function parseBrazilianDate(raw: string): string | null {
  const match = raw.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

  if (!match) {
    return null;
  }

  const [, day, month, year] = match;

  const date = `${year}-${month}-${day}`;
  return isCivilDate(date) ? date : null;
}

// "yyyy-mm-dd" -> "yyyy-mm-dd" (valida e normaliza)
export function parseIsoDate(raw: string): string | null {
  const match = raw.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (!match) {
    return null;
  }

  const [, year, month, day] = match;

  const date = `${year}-${month}-${day}`;
  return isCivilDate(date) ? date : null;
}

// "YYYYMMDD" (com hora opcional) -> "yyyy-mm-dd"
export function parseOfxDate(raw: string): string | null {
  const match = raw.trim().slice(0, 8).match(/^(\d{4})(\d{2})(\d{2})$/);

  if (!match) {
    return null;
  }

  const [, year, month, day] = match;

  const date = `${year}-${month}-${day}`;
  return isCivilDate(date) ? date : null;
}

// Converte um lançamento bruto (data + descrição + valor assinado) no formato interno.
export function toImportedTransaction({
  date,
  position,
  description,
  signedAmount,
  externalId,
}: {
  date: string | null;
  position?: number;
  description: string;
  signedAmount: number | null;
  externalId?: string | null;
}): ImportedTransaction | null {
  if (!isCivilDate(date)) {
    if (position !== undefined) throw new StatementRowError(position, "Data inválida");
    return null;
  }
  if (signedAmount === null || !Number.isFinite(signedAmount)) {
    return null;
  }

  const amount = Math.abs(statementAmount(String(signedAmount)));

  // Ignora lançamentos de valor zero (linhas de saldo, estornos neutros, etc.).
  if (amount === 0) {
    return null;
  }

  const transaction: ImportedTransaction = {
    date,
    description: description.trim() || "Importado",
    amount,
    type: signedAmount < 0 ? "expense" : "income",
  };

  if (externalId && externalId.trim()) {
    transaction.externalId = externalId.trim();
  }

  return transaction;
}
