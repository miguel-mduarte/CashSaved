"use server";
import { isCivilDate } from "@/lib/civil-date";
import { parseMoney } from "@/lib/money";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ASSET_TYPES, type AssetType } from "@/types/investment";

const mvpOperationTypes = ["buy", "sell", "dividend"] as const;
type MvpOperationType = (typeof mvpOperationTypes)[number];

function normalizeText(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizePositiveNumber(value: FormDataEntryValue | null) {
  const normalized = normalizeText(value).replace(",", ".");
  return /^\d{1,12}(?:\.\d{1,8})?$/.test(normalized) && /[1-9]/.test(normalized)
    ? normalized
    : null;
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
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
    redirect("/dashboard/investments?status=error");
  }

  refreshInvestments();
  redirect("/dashboard/investments?status=portfolio-created");
}

export async function createInvestmentOperation(formData: FormData) {
  const requestId = normalizeText(formData.get("request_id"));
  const portfolioId = normalizeText(formData.get("portfolio_id"));
  const operationType = normalizeText(formData.get("type"));
  const symbol = normalizeText(formData.get("symbol")).toUpperCase();
  const assetName = normalizeText(formData.get("asset_name"));
  const assetType = normalizeText(formData.get("asset_type"));
  const market = normalizeText(formData.get("market")).toUpperCase();
  const transactionDate = normalizeText(formData.get("transaction_date"));
  const notes = normalizeText(formData.get("notes"));
  const fees = parseMoney(normalizeText(formData.get("fees")) || "0");
  const rawPrice = normalizePositiveNumber(formData.get("price"));
  const rawQuantity = normalizePositiveNumber(formData.get("quantity"));

  if (
    !isUuid(requestId) ||
    !isUuid(portfolioId) ||
    !isMvpOperationType(operationType) ||
    !symbol ||
    !assetName ||
    !isAssetType(assetType) ||
    !market ||
    !isCivilDate(transactionDate) ||
    fees === null ||
    rawPrice === null ||
    (operationType !== "dividend" && rawQuantity === null)
  ) {
    redirect("/dashboard/investments?status=invalid");
  }

  const { supabase } = await getAuthenticatedContext();
  const { error } = await supabase.rpc("record_investment", {
    p_id: requestId,
    p_portfolio: portfolioId,
    p_symbol: symbol,
    p_market: market,
    p_name: assetName,
    p_asset_type: assetType,
    p_type: operationType,
    p_quantity: operationType === "dividend" ? "0" : rawQuantity,
    p_price: rawPrice,
    p_fees: fees.toFixed(2),
    p_date: transactionDate,
    p_notes: notes || null,
  });
  if (error) {
    const status =
      error.code === "P6001"
        ? "insufficient"
        : ["22023", "23514", "22003", "42501"].includes(error.code)
          ? "invalid"
          : "error";
    redirect("/dashboard/investments?status=" + status);
  }
  refreshInvestments();
  redirect("/dashboard/investments?status=operation-created");
}
