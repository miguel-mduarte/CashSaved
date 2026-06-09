"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  ASSET_TYPES,
  type AssetType,
  type InvestmentTransactionType,
} from "@/types/investment";

const mvpOperationTypes = ["buy", "sell", "dividend"] as const;
type MvpOperationType = (typeof mvpOperationTypes)[number];

function normalizeText(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizePositiveNumber(value: FormDataEntryValue | null) {
  const normalized = normalizeText(value).replace(",", ".");
  const number = Number(normalized);

  return Number.isFinite(number) && number > 0 ? number : null;
}

function normalizeNonNegativeNumber(value: FormDataEntryValue | null) {
  const normalized = normalizeText(value).replace(",", ".");
  const number = Number(normalized || "0");

  return Number.isFinite(number) && number >= 0 ? number : null;
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

function isValidDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isAssetType(value: string): value is AssetType {
  return ASSET_TYPES.includes(value as AssetType);
}

function isMvpOperationType(value: string): value is MvpOperationType {
  return mvpOperationTypes.includes(value as MvpOperationType);
}

async function getAuthenticatedContext() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return { supabase, user };
}

function refreshInvestments() {
  revalidatePath("/dashboard/investments");
}

export async function createPortfolio(formData: FormData) {
  const name = normalizeText(formData.get("name"));
  const description = normalizeText(formData.get("description"));

  if (!name || name.length > 80) {
    redirect("/dashboard/investments?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const { count } = await supabase
    .from("portfolios")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);

  const { error } = await supabase.from("portfolios").insert({
    user_id: user.id,
    name,
    description: description || null,
    is_default: (count ?? 0) === 0,
  });

  if (error) {
    console.error("Failed to create portfolio", error);
    redirect("/dashboard/investments?status=error");
  }

  refreshInvestments();
  redirect("/dashboard/investments?status=portfolio-created");
}

export async function createInvestmentOperation(formData: FormData) {
  const portfolioId = normalizeText(formData.get("portfolio_id"));
  const operationType = normalizeText(formData.get("type"));
  const symbol = normalizeText(formData.get("symbol")).toUpperCase();
  const assetName = normalizeText(formData.get("asset_name"));
  const assetType = normalizeText(formData.get("asset_type"));
  const market = normalizeText(formData.get("market")).toUpperCase();
  const transactionDate = normalizeText(formData.get("transaction_date"));
  const notes = normalizeText(formData.get("notes"));
  const fees = normalizeNonNegativeNumber(formData.get("fees"));
  const rawPrice = normalizePositiveNumber(formData.get("price"));
  const rawQuantity = normalizePositiveNumber(formData.get("quantity"));

  if (
    !isUuid(portfolioId) ||
    !isMvpOperationType(operationType) ||
    !symbol ||
    !assetName ||
    !isAssetType(assetType) ||
    !market ||
    !isValidDate(transactionDate) ||
    fees === null ||
    rawPrice === null ||
    (operationType !== "dividend" && rawQuantity === null)
  ) {
    redirect("/dashboard/investments?status=invalid");
  }

  const quantity = operationType === "dividend" ? 0 : rawQuantity!;
  const { supabase, user } = await getAuthenticatedContext();
  const { data: portfolio } = await supabase
    .from("portfolios")
    .select("id")
    .eq("id", portfolioId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!portfolio) {
    redirect("/dashboard/investments?status=invalid");
  }

  let { data: asset } = await supabase
    .from("assets")
    .select("id")
    .eq("symbol", symbol)
    .eq("market", market)
    .maybeSingle();

  if (!asset) {
    const { data: createdAsset, error: assetError } = await supabase
      .from("assets")
      .insert({
        symbol,
        name: assetName,
        type: assetType,
        market,
        currency: "BRL",
      })
      .select("id")
      .single();

    if (assetError || !createdAsset) {
      console.error("Failed to create asset", assetError);
      redirect("/dashboard/investments?status=error");
    }

    asset = createdAsset;
  }

  if (operationType === "sell") {
    const { data: positionTransactions } = await supabase
      .from("investment_transactions")
      .select("type, quantity")
      .eq("user_id", user.id)
      .eq("portfolio_id", portfolioId)
      .eq("asset_id", asset.id)
      .in("type", ["buy", "sell"]);

    const availableQuantity = (positionTransactions ?? []).reduce(
      (total, transaction) =>
        total +
        (transaction.type === "buy" ? 1 : -1) *
          Number(transaction.quantity),
      0
    );

    if (quantity > availableQuantity) {
      redirect("/dashboard/investments?status=insufficient");
    }
  }

  const { error } = await supabase.from("investment_transactions").insert({
    user_id: user.id,
    portfolio_id: portfolioId,
    asset_id: asset.id,
    type: operationType as InvestmentTransactionType,
    quantity,
    price: rawPrice,
    fees,
    currency: "BRL",
    transaction_date: transactionDate,
    notes: notes || null,
  });

  if (error) {
    console.error("Failed to create investment operation", error);
    redirect("/dashboard/investments?status=error");
  }

  refreshInvestments();
  redirect("/dashboard/investments?status=operation-created");
}
