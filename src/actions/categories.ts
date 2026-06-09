"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { categoryColors, type CategoryColor } from "@/types/category";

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

export async function createCategory(formData: FormData) {
  const name = normalizeText(formData.get("name"));
  const color = normalizeText(formData.get("color"));

  if (!name || name.length > 60 || !isCategoryColor(color)) {
    redirect("/dashboard/categories?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const { error } = await supabase.from("categories").insert({
    user_id: user.id,
    name,
    color,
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

  if (!isUuid(id) || !name || name.length > 60 || !isCategoryColor(color)) {
    redirect("/dashboard/categories?status=invalid");
  }

  const { supabase, user } = await getAuthenticatedContext();
  const { count, error } = await supabase
    .from("categories")
    .update({ name, color }, { count: "exact" })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    console.error("Failed to update category", error);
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
