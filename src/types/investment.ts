export const ASSET_TYPES = [
  "stock",
  "etf",
  "fii",
  "crypto",
  "fixed_income",
  "other",
] as const;

export type AssetType = (typeof ASSET_TYPES)[number];

export const INVESTMENT_TRANSACTION_TYPES = [
  "buy",
  "sell",
  "dividend",
  "interest",
  "split",
  "transfer_in",
  "transfer_out",
  "fee",
] as const;

export type InvestmentTransactionType =
  (typeof INVESTMENT_TRANSACTION_TYPES)[number];

export type Asset = {
  id: string;
  symbol: string;
  name: string;
  type: AssetType;
  market: string | null;
  currency: string;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type AssetPrice = {
  asset_id: string;
  price: string;
  currency: string;
  source: string | null;
  fetched_at: string;
};

export type Portfolio = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
};

export type InvestmentTransaction = {
  id: string;
  user_id: string;
  portfolio_id: string;
  asset_id: string;
  type: InvestmentTransactionType;
  quantity: string;
  price: string;
  fees: string;
  currency: string;
  transaction_date: string;
  notes?: string | null;
  position_order: string | null;
  created_at: string;
  updated_at: string;
};

export type Holding = {
  asset_id: string;
  quantity: string;
  average_cost: string;
  invested: string;
  realized_pnl: string;
};
