export const transactionTypes = ["income", "expense"] as const;
export const transactionFilterTypes = ["all", ...transactionTypes] as const;

export type TransactionType = (typeof transactionTypes)[number];
export type TransactionFilterType = (typeof transactionFilterTypes)[number];

export type Transaction = {
  id: string;
  user_id: string;
  category_id: string | null;
  title: string;
  description: string | null;
  amount: number | string;
  type: TransactionType;
  transaction_date: string;
  created_at: string;
  updated_at: string;
};
