export const transactionTypes = ["income", "expense"] as const;
export const transactionFilterTypes = ["all", ...transactionTypes] as const;

export type TransactionType = (typeof transactionTypes)[number];
export type TransactionFilterType = (typeof transactionFilterTypes)[number];

export type Transaction = {
  invoice_entry?: boolean;
  id: string;
  user_id: string;
  category_id: string | null;
  account_id: string | null;
  credit_card_id: string | null;
  title: string;
  description: string | null;
  amount: number | string;
  type: TransactionType;
  transaction_date: string;
  created_at: string;
  updated_at: string;
};

// Codifica o vínculo de uma transação para um único campo de formulário.
// "account:<uuid>" | "card:<uuid>" | "none"
export function encodeTransactionSource(transaction: {
  account_id: string | null;
  credit_card_id: string | null;
}) {
  if (transaction.account_id) {
    return `account:${transaction.account_id}`;
  }

  if (transaction.credit_card_id) {
    return `card:${transaction.credit_card_id}`;
  }

  return "none";
}
