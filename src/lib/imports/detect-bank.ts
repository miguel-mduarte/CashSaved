import { StatementAmountError, StatementRowError } from "@/lib/imports/normalize";
import { parseInterCsv } from "@/lib/imports/parsers/inter";
import { parseMercadoPagoPdf } from "@/lib/imports/parsers/mercado-pago";
import { parseNubankCsv } from "@/lib/imports/parsers/nubank";
import { parsePicpayCsv } from "@/lib/imports/parsers/picpay";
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

  // PicPay exporta o cabeçalho "data;hora;tipo" ou "data,hora,tipo" conforme o
  // locale do app (pt-BR usa ";" porque a vírgula é o separador decimal).
  if (/data\s*[;,]\s*hora\s*[;,]\s*tipo/.test(lowerContent)) {
    return { format: "csv", bank: "picpay" };
  }

  // PDF: o texto já foi extraído por extractPdfText antes de chegar aqui.
  if (lowerContent.includes("detalhe dos movimentos")) {
    return { format: "pdf", bank: "mercado-pago" };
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
        "Não reconhecemos o formato deste arquivo. Suportamos OFX, CSV (Nubank, Inter, PicPay) e PDF do Mercado Pago.",
    };
  }

  try {
    return parseDetected(detection, content);
  } catch (error) {
    if (error instanceof StatementRowError) {
      const unit = detection.format === "ofx" ? "movimento" : "linha";
      return { ok: false, error: `${error.message} no extrato (${unit} ${error.position}). Corrija o arquivo e tente novamente. Nenhuma linha foi importada.` };
    }
    if (!(error instanceof StatementAmountError)) throw error;
    return {
      ok: false,
      error: `Valor inválido no extrato (${detection.format === "ofx" ? "movimento" : "linha"} ${error.position}). Confira o formato, os centavos e o limite de R$ 9.999.999.999,99. Nenhuma linha foi importada.`,
    };
  }
}

function parseDetected(detection: StatementDetection, content: string): ParseStatementResult {
  let transactions;

  if (detection.format === "ofx") {
    transactions = parseOfx(content, { strict: true });
  } else if (detection.bank === "mercado-pago") {
    transactions = parseMercadoPagoPdf(content);
  } else if (detection.bank === "inter") {
    transactions = parseInterCsv(content);
  } else if (detection.bank === "picpay") {
    transactions = parsePicpayCsv(content);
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
