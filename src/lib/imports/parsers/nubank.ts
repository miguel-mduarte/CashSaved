import { splitCsvLine, splitLines } from "@/lib/imports/parse-csv";
import {
  parseBrazilianDate,
  parseDecimalAmount,
  StatementRowError,
  toImportedTransaction,
} from "@/lib/imports/normalize";
import type { ImportedTransaction } from "@/types/import";

// CSV de conta do Nubank: "Data,Valor,Identificador,Descrição"
// Data: dd/mm/yyyy · Valor: ponto decimal com sinal (ex: -89.90)
export function parseNubankCsv(content: string): ImportedTransaction[] {
  const transactions: ImportedTransaction[] = [];

  for (const [index, line] of splitLines(content).entries()) {
    if (line.trim() === "") {
      continue;
    }

    const columns = splitCsvLine(line, ",");

    if (columns.length < 4) {
      throw new StatementRowError(index + 1);
    }

    const [data, valor, identificador, descricao] = columns;

    if (data.toLowerCase() === "data") {
      continue; // cabeçalho
    }

    const transaction = toImportedTransaction({
      position: index + 1,
      date: parseBrazilianDate(data),
      description: descricao,
      signedAmount: parseDecimalAmount(valor, index + 1),
      externalId: identificador,
    });

    if (transaction) {
      transactions.push(transaction);
    }
  }

  return transactions;
}
