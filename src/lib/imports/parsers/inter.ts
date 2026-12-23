import { splitCsvLine, splitLines } from "@/lib/imports/parse-csv";
import {
  parseBrazilianAmount,
  parseBrazilianDate,
  StatementRowError,
  toImportedTransaction,
} from "@/lib/imports/normalize";
import type { ImportedTransaction } from "@/types/import";

// CSV de conta corrente do Inter, com preâmbulo e separador ";":
// "Data Lançamento;Histórico;Descrição;Valor;Saldo"
// Data: dd/mm/yyyy · Valor: vírgula decimal com sinal (ex: -5.000,00)
export function parseInterCsv(content: string): ImportedTransaction[] {
  const transactions: ImportedTransaction[] = [];
  let started = false;

  for (const [index, line] of splitLines(content).entries()) {
    if (!started) {
      const normalized = line
        .toLowerCase()
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "");

      if (normalized.startsWith("data lancamento;")) {
        started = true;
      }

      continue;
    }

    if (line.trim() === "") {
      continue;
    }

    const columns = splitCsvLine(line, ";");

    if (columns.length < 4) {
      throw new StatementRowError(index + 1);
    }

    const [data, historico, descricao, valor] = columns;
    const description = descricao.trim() || historico.trim();

    const transaction = toImportedTransaction({
      position: index + 1,
      date: parseBrazilianDate(data),
      description,
      signedAmount: parseBrazilianAmount(valor, index + 1),
    });

    if (transaction) {
      transactions.push(transaction);
    }
  }

  return transactions;
}
