"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  categoryColors,
  categoryTypes,
  type Category,
  type CategoryColor,
  type CategoryType,
} from "@/types/category";

function normalizeText(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

function isCategoryColor(value: string): value is CategoryColor {
  return categoryColors.some((color) => color.value === value);
}

function isCategoryType(value: string): value is CategoryType {
  return categoryTypes.includes(value as CategoryType);
}

// Cor determinística a partir do nome, para categorias criadas automaticamente.
function pickColorForName(name: string) {
  let sum = 0;
  for (const char of name) {
    sum += char.charCodeAt(0);
  }
  return categoryColors[sum % categoryColors.length].value;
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

function refreshCategoryData() {
  revalidatePath("/dashboard/categories");
  revalidatePath("/dashboard/transactions");
  revalidatePath("/dashboard");
}

export type CreateCategoryResult =
  | { ok: true; category: Category }
  | { ok: false };

// Cria uma categoria e devolve o registro, sem redirect — usada na importação
// para criar categorias sugeridas sem perder o estado da revisão.
export async function createCategoryFromSuggestion(
  name: string,
  type: CategoryType,
  color?: string
): Promise<CreateCategoryResult> {
  const trimmed = typeof name === "string" ? name.trim() : "";

  if (!trimmed || trimmed.length > 60 || !isCategoryType(type)) {
    return { ok: false };
  }

  const resolvedColor =
    color && isCategoryColor(color) ? color : pickColorForName(trimmed);

  const { supabase, user } = await getAuthenticatedContext();
  const { data, error } = await supabase
    .from("categories")
    .insert({
      user_id: user.id,
      name: trimmed,
      color: resolvedColor,
      type,
    })
    .select("id, user_id, name, color, type, created_at, updated_at")
    .single();

  if (error || !data) {
    console.error("Failed to create category from suggestion", error);
    return { ok: false };
  }

  refreshCategoryData();

  return { ok: true, category: data as Category };
}

export async function createCategory(formData: FormData) {
  const name = normalizeText(formData.get("name"));
  const color = normalizeText(formData.get("color"));
  const type = normalizeText(formData.get("type"));

  if (
    !name ||
    name.length > 60 ||
    !isCategoryColor(color) ||
    !isCategoryType(type)
  ) {
    redirect("/dashboard/categories?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const { error } = await supabase.from("categories").insert({
    user_id: user.id,
    name,
    color,
    type,
  });

  if (error) {
    console.error("Failed to create category", error);
    redirect("/dashboard/categories?status=error");
  }

  refreshCategoryData();
  redirect("/dashboard/categories?status=created");
}

export async function updateCategory(formData: FormData) {
  const id = normalizeText(formData.get("id"));
  const name = normalizeText(formData.get("name"));
  const color = normalizeText(formData.get("color"));
  const type = normalizeText(formData.get("type"));

  if (
    !isUuid(id) ||
    !name ||
    name.length > 60 ||
    !isCategoryColor(color) ||
    !isCategoryType(type)
  ) {
    redirect("/dashboard/categories?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const { count, error } = await supabase
    .from("categories")
    .update({ name, color, type }, { count: "exact" })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    if (error.code === "23503") redirect("/dashboard/categories?status=in-use");
    redirect("/dashboard/categories?status=error");
  }

  if (count === 0) {
    redirect("/dashboard/categories?status=not-found");
  }

  refreshCategoryData();
  redirect("/dashboard/categories?status=updated");
}

export async function deleteCategory(formData: FormData) {
  const id = normalizeText(formData.get("id"));

  if (!isUuid(id)) {
    redirect("/dashboard/categories?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const { count, error } = await supabase
    .from("categories")
    .delete({ count: "exact" })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    console.error("Failed to delete category", error);
    redirect("/dashboard/categories?status=error");
  }

  if (count === 0) {
    redirect("/dashboard/categories?status=not-found");
  }

  refreshCategoryData();
  redirect("/dashboard/categories?status=deleted");
}

export async function bulkDeleteCategories(formData: FormData) {
  const ids = formData.getAll("ids").map(String).filter(isUuid);

  if (ids.length === 0) {
    redirect("/dashboard/categories?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const { error } = await supabase
    .from("categories")
    .delete()
    .in("id", ids)
    .eq("user_id", user.id);

  if (error) {
    console.error("Failed to bulk delete categories", error);
    redirect("/dashboard/categories?status=error");
  }

  refreshCategoryData();
  redirect("/dashboard/categories?status=bulk-deleted");
}

// =========================================
// OTIMISTAS — SEM REDIRECT
// =========================================

export async function deleteCategoryById(id: string): Promise<{ ok: boolean }> {
  if (!isUuid(id)) return { ok: false };
  const { supabase, user } = await getAuthenticatedContext();
  const { count, error } = await supabase
    .from("categories")
    .delete({ count: "exact" })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error || !count) return { ok: false };
  refreshCategoryData();
  return { ok: true };
}

export async function bulkDeleteCategoriesByIds(
  ids: string[]
): Promise<{ ok: boolean }> {
  const validIds = ids.filter(isUuid);
  if (!validIds.length) return { ok: false };
  const { supabase, user } = await getAuthenticatedContext();
  const { error } = await supabase
    .from("categories")
    .delete()
    .in("id", validIds)
    .eq("user_id", user.id);
  if (error) return { ok: false };
  refreshCategoryData();
  return { ok: true };
}

export async function updateCategoryAction(
  formData: FormData
): Promise<{ ok: boolean; inUse?: boolean }> {
  const id = normalizeText(formData.get("id"));
  const name = normalizeText(formData.get("name"));
  const color = normalizeText(formData.get("color"));
  const type = normalizeText(formData.get("type"));

  if (
    !isUuid(id) ||
    !name ||
    name.length > 60 ||
    !isCategoryColor(color) ||
    !isCategoryType(type)
  ) {
    return { ok: false };
  }

  const { supabase, user } = await getAuthenticatedContext();
  const { count, error } = await supabase
    .from("categories")
    .update({ name, color, type }, { count: "exact" })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error || !count) return { ok: false, inUse: error?.code === "23503" };
  refreshCategoryData();
  return { ok: true };
}
