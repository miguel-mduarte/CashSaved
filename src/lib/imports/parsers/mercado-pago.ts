import { splitLines } from "@/lib/imports/parse-csv";
import {
  parseBrazilianCurrency,
  StatementRowError,
  toImportedTransaction,
} from "@/lib/imports/normalize";
import type { ImportedTransaction } from "@/types/import";

// Extrato PDF do Mercado Pago (texto extraído por `extractPdfText`).
//
// Cada movimento termina numa linha-âncora `<id> R$ <valor> R$ <saldo>`, onde o
// primeiro valor é o lançamento (com sinal) e o segundo é o saldo corrente. O
// movimento pode ocupar uma linha só ou várias (descrição quebrada):
//   "04-05-2026 Rendimentos 1743198237321 R$ 0,07 R$ 156,70"
//   "05-05-2026" / "Pix recebido REDE VISTORIAS" / "157810271046 R$ 165,19 R$ 321,96"
//
// Ancoramos na linha terminadora e no início por data (DD-MM-YYYY) para isolar
// cada bloco, ignorando cabeçalhos/rodapés que aparecem entre transações.
const TERMINATOR = /(\d{6,})\s+R\$\s*(-?[\d.,]+)\s+R\$\s*-?[\d.,]+\s*$/;
const DATE_PREFIX = /^(\d{2})-(\d{2})-(\d{4})/;

export function parseMercadoPagoPdf(content: string): ImportedTransaction[] {
  const transactions: ImportedTransaction[] = [];
  let startLine = 0;
  let buffer: string[] = [];
  let started = false;

  for (const [index, rawLine] of splitLines(content).entries()) {
    const line = rawLine.trim();

    if (line === "") {
      continue;
    }

    if (!started) {
      // A tabela de movimentos começa após este cabeçalho.
      if (/detalhe dos movimentos/i.test(line)) {
        started = true;
      }

      continue;
    }

    if (DATE_PREFIX.test(line)) {
      if (buffer.length) throw new StatementRowError(startLine);
      startLine = index + 1;
      buffer = [line];
    } else if (buffer.length > 0) {
      buffer.push(line);
    } else {
      if (TERMINATOR.test(line)) throw new StatementRowError(index + 1, "Data ausente");
      continue;
    }

    const text = buffer.join(" ").replace(/\s+/g, " ").trim();
    const terminator = text.match(TERMINATOR);

    if (!terminator) {
      continue;
    }

    const dateMatch = text.match(DATE_PREFIX);

    if (dateMatch) {
      const [, day, month, year] = dateMatch;
      const description = text.slice(dateMatch[0].length, terminator.index).trim();

      const transaction = toImportedTransaction({
        position: startLine,
        date: `${year}-${month}-${day}`,
        description,
        signedAmount: parseBrazilianCurrency(terminator[2], index + 1),
        externalId: terminator[1],
      });

      if (transaction) {
        transactions.push(transaction);
      }
    }

    buffer = [];
  }

  if (buffer.length) throw new StatementRowError(startLine);
  return transactions;
}
