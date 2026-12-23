import {
  parseDecimalAmount,
  StatementAmountError,
  parseOfxDate,
  toImportedTransaction,
} from "@/lib/imports/normalize";
import type { ImportedTransaction } from "@/types/import";

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&apos;/gi, "'");
}

// Lê uma tag SGML do OFX: <TAG>valor (valor vai até nova linha ou próxima tag).
function readTag(body: string, tag: string): string | null {
  const match = body.match(new RegExp(`<${tag}>([^<\\r\\n]*)`, "i"));

  return match ? decodeEntities(match[1]).trim() : null;
}

// Parser genérico de OFX (SGML/XML), compatível com a maioria dos bancos.
export function parseOfx(content: string, { strict = false } = {}): ImportedTransaction[] {
  const transactions: ImportedTransaction[] = [];
  const blocks = content.split(/<STMTTRN>/i).slice(1);

  for (const [index, block] of blocks.entries()) {
    const body = block.split(/<\/STMTTRN>/i)[0];
    const amountRaw = readTag(body, "TRNAMT");
    const dateRaw = readTag(body, "DTPOSTED");
    const name = readTag(body, "NAME");
    const memo = readTag(body, "MEMO");

    const description = name || memo || "Importado";

    let signedAmount;
    try {
      signedAmount = parseDecimalAmount(amountRaw ?? "", index + 1);
    } catch (error) {
      if (strict || !(error instanceof StatementAmountError)) throw error;
      continue;
    }

    const transaction = toImportedTransaction({
      position: strict ? index + 1 : undefined,
      date: dateRaw ? parseOfxDate(dateRaw) : null,
      description,
      signedAmount,
      externalId: readTag(body, "FITID"),
    });

    if (transaction) {
      transactions.push(transaction);
    }
  }

  return transactions;
}
