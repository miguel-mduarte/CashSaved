import { categoryColors } from "@/types/category";

// Paleta de cores compartilhada com categorias para manter a identidade visual.
export const accountColors = categoryColors;

export const accountTypes = [
  "checking",
  "savings",
  "cash",
  "investment",
] as const;

export type AccountType = (typeof accountTypes)[number];

export const accountTypeLabels: Record<AccountType, string> = {
  checking: "Conta corrente",
  savings: "Poupança",
  cash: "Dinheiro",
  investment: "Investimentos",
};

export const cardBrands = [
  "visa",
  "mastercard",
  "elo",
  "amex",
  "hipercard",
  "other",
] as const;

export type CardBrand = (typeof cardBrands)[number];

export const cardBrandLabels: Record<CardBrand, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  elo: "Elo",
  amex: "American Express",
  hipercard: "Hipercard",
  other: "Outra",
};

export type Account = {
  id: string;
  user_id: string;
  name: string;
  bank: string | null;
  type: AccountType;
  initial_balance: number | string;
  opening_date?: string | null;
  currentBalance?: number | null;
  color: string | null;
  created_at: string;
  updated_at: string;
};

export type CreditCard = {
  id: string;
  user_id: string;
  account_id: string;
  name: string;
  bank: string | null;
  brand: CardBrand | null;
  credit_limit: number | string;
  used_amount: number | string;
  closing_day: number | null;
  due_day: number | null;
  color: string | null;
  created_at: string;
  updated_at: string;
};

export type AccountsSummary = {
  totalBalance: number | null;
  totalLimit: number;
  usedLimit: number;
  availableLimit: number;
};
