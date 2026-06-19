import { parseInterCsv } from "@/lib/imports/parsers/inter";
import { parseNubankCsv } from "@/lib/imports/parsers/nubank";
import { parseOfx } from "@/lib/imports/parse-ofx";
import type { ParseStatementResult, StatementDetection } from "@/types/import";

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

export function detectStatement(
  filename: string,
  content: string
): StatementDetection | null {
  const lowerContent = normalize(content);
  const lowerName = filename.toLowerCase();

  if (lowerContent.includes("<ofx>") || lowerName.endsWith(".ofx")) {
    return { format: "ofx", bank: detectOfxBank(content) };
  }

  if (
    lowerContent.includes("data lancamento;") ||
    lowerContent.includes("extrato conta corrente")
  ) {
    return { format: "csv", bank: "inter" };
  }

  if (lowerContent.includes("data,valor,identificador")) {
    return { format: "csv", bank: "nubank" };
  }

  return null;
}

function detectOfxBank(content: string): string | null {
  const match = content.match(/<ORG>([^<\r\n]+)/i);

  return match ? match[1].trim() : null;
}

// Orquestra detecção + parser e devolve o resultado normalizado.
export function parseStatement(
  filename: string,
  content: string
): ParseStatementResult {
  const detection = detectStatement(filename, content);

  if (!detection) {
    return {
      ok: false,
      error:
        "Não reconhecemos o formato deste arquivo. Suportamos OFX e CSV do Nubank e do Inter.",
    };
  }

  let transactions;

  if (detection.format === "ofx") {
    transactions = parseOfx(content);
  } else if (detection.bank === "inter") {
    transactions = parseInterCsv(content);
  } else {
    transactions = parseNubankCsv(content);
  }

  if (transactions.length === 0) {
    return {
      ok: false,
      error:
        "Nenhuma transação encontrada no arquivo. Confira se o extrato está completo.",
    };
  }

  return {
    ok: true,
    format: detection.format,
    bank: detection.bank,
    transactions,
  };
}
