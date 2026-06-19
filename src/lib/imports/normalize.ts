import type { ImportedTransaction } from "@/types/import";

// "5.000,00" | "-33,52" | "1.234,56" -> número (vírgula decimal, ponto milhar)
export function parseBrazilianAmount(raw: string): number | null {
  const cleaned = raw
    .trim()
    .replace(/\s/g, "")
    .replace(/\./g, "")
    .replace(",", ".");

  if (cleaned === "" || cleaned === "-") {
    return null;
  }

  const value = Number(cleaned);

  return Number.isFinite(value) ? value : null;
}

// "-89.90" | "1500.00" -> número (ponto decimal)
export function parseDecimalAmount(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s/g, "");

  if (cleaned === "" || cleaned === "-") {
    return null;
  }

  const value = Number(cleaned);

  return Number.isFinite(value) ? value : null;
}

// "dd/mm/yyyy" -> "yyyy-mm-dd"
export function parseBrazilianDate(raw: string): string | null {
  const match = raw.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

  if (!match) {
    return null;
  }

  const [, day, month, year] = match;

  return `${year}-${month}-${day}`;
}

// "YYYYMMDD" (com hora opcional) -> "yyyy-mm-dd"
export function parseOfxDate(raw: string): string | null {
  const match = raw.trim().slice(0, 8).match(/^(\d{4})(\d{2})(\d{2})$/);

  if (!match) {
    return null;
  }

  const [, year, month, day] = match;

  return `${year}-${month}-${day}`;
}

// Converte um lançamento bruto (data + descrição + valor assinado) no formato interno.
export function toImportedTransaction({
  date,
  description,
  signedAmount,
  externalId,
}: {
  date: string | null;
  description: string;
  signedAmount: number | null;
  externalId?: string | null;
}): ImportedTransaction | null {
  if (!date || signedAmount === null || !Number.isFinite(signedAmount)) {
    return null;
  }

  const amount = Math.abs(Number(signedAmount.toFixed(2)));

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
