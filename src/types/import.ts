import type { TransactionType } from "@/types/transaction";

export const importFormats = ["csv", "ofx", "pdf"] as const;
export type ImportFormat = (typeof importFormats)[number];

// Formato interno único produzido por todos os parsers.
export type ImportedTransaction = {
  date: string; // yyyy-mm-dd
  description: string;
  amount: number; // sempre positivo
  type: TransactionType; // income | expense (carrega o sinal)
  externalId?: string; // FITID do OFX, para deduplicação futura
};

export type StatementDetection = {
  format: ImportFormat;
  bank: string | null;
};

export type ParseStatementResult =
  | {
      ok: true;
      format: ImportFormat;
      bank: string | null;
      transactions: ImportedTransaction[];
    }
  | {
      ok: false;
      error: string;
    };
