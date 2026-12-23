import { splitCsvLine, splitLines } from "@/lib/imports/parse-csv";
import {
  parseBrazilianCurrency,
  parseBrazilianDate,
  parseIsoDate,
  StatementRowError,
  toImportedTransaction,
} from "@/lib/imports/normalize";
import type { ImportedTransaction } from "@/types/import";

// CSV de conta do PicPay:
// data;hora;tipo;"origem / destino";valor;"forma de pagamento"
// O separador é "," ou ";" conforme o locale do app (pt-BR usa ";" porque a
// vírgula é o separador decimal). Data: yyyy-mm-dd ou dd/mm/yyyy.
// Valor: "−R$ 13,00" / "+R$ 4.000,00" (R$, sinal +/− e vírgula decimal).
function detectDelimiter(headerLine: string): "," | ";" {
  const semicolons = (headerLine.match(/;/g) ?? []).length;
  const commas = (headerLine.match(/,/g) ?? []).length;

  return semicolons > commas ? ";" : ",";
}

export function parsePicpayCsv(content: string): ImportedTransaction[] {
  const transactions: ImportedTransaction[] = [];
  // Remove o BOM para não contaminar o cabeçalho nem a detecção de separador.
  const lines = splitLines(content.replace(/^﻿/, ""));
  const headerLine = lines.find((line) => line.trim() !== "") ?? "";
  const delimiter = detectDelimiter(headerLine);

  for (const [index, line] of lines.entries()) {
    if (line.trim() === "") {
      continue;
    }

    const columns = splitCsvLine(line, delimiter);

    if (columns.length < 5) {
      throw new StatementRowError(index + 1);
    }

    const [data, , tipo, origemDestino, valor] = columns;

    if (data.toLowerCase() === "data") {
      continue; // cabeçalho
    }

    // "origem / destino" identifica a contraparte; "tipo" é o fallback (ex: cofrinho).
    const description = origemDestino.trim() || tipo.trim();

    const transaction = toImportedTransaction({
      // Aceita data ISO (yyyy-mm-dd) ou brasileira (dd/mm/yyyy).
      position: index + 1,
      date: parseIsoDate(data) ?? parseBrazilianDate(data),
      description,
      signedAmount: parseBrazilianCurrency(valor, index + 1),
    });

    if (transaction) {
      transactions.push(transaction);
    }
  }

  return transactions;
}
