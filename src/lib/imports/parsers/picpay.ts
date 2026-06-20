import { splitCsvLine, splitLines } from "@/lib/imports/parse-csv";
import {
  parseBrazilianCurrency,
  parseIsoDate,
  toImportedTransaction,
} from "@/lib/imports/normalize";
import type { ImportedTransaction } from "@/types/import";

// CSV de conta do PicPay:
// data,hora,tipo,"origem / destino",valor,"forma de pagamento"
// Data: yyyy-mm-dd · Valor: "−R$ 13,00" / "+R$ 4.000,00" (R$, sinal +/− e vírgula decimal)
export function parsePicpayCsv(content: string): ImportedTransaction[] {
  const transactions: ImportedTransaction[] = [];

  for (const line of splitLines(content)) {
    if (line.trim() === "") {
      continue;
    }

    const columns = splitCsvLine(line, ",");

    if (columns.length < 5) {
      continue;
    }

    const [data, , tipo, origemDestino, valor] = columns;

    if (data.toLowerCase() === "data") {
      continue; // cabeçalho
    }

    // "origem / destino" identifica a contraparte; "tipo" é o fallback (ex: cofrinho).
    const description = origemDestino.trim() || tipo.trim();

    const transaction = toImportedTransaction({
      date: parseIsoDate(data),
      description,
      signedAmount: parseBrazilianCurrency(valor),
    });

    if (transaction) {
      transactions.push(transaction);
    }
  }

  return transactions;
}
