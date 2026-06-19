import { splitCsvLine, splitLines } from "@/lib/imports/parse-csv";
import {
  parseBrazilianDate,
  parseDecimalAmount,
  toImportedTransaction,
} from "@/lib/imports/normalize";
import type { ImportedTransaction } from "@/types/import";

// CSV de conta do Nubank: "Data,Valor,Identificador,Descrição"
// Data: dd/mm/yyyy · Valor: ponto decimal com sinal (ex: -89.90)
export function parseNubankCsv(content: string): ImportedTransaction[] {
  const transactions: ImportedTransaction[] = [];

  for (const line of splitLines(content)) {
    if (line.trim() === "") {
      continue;
    }

    const columns = splitCsvLine(line, ",");

    if (columns.length < 4) {
      continue;
    }

    const [data, valor, identificador, descricao] = columns;

    if (data.toLowerCase() === "data") {
      continue; // cabeçalho
    }

    const transaction = toImportedTransaction({
      date: parseBrazilianDate(data),
      description: descricao,
      signedAmount: parseDecimalAmount(valor),
      externalId: identificador,
    });

    if (transaction) {
      transactions.push(transaction);
    }
  }

  return transactions;
}
