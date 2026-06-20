"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type UpdateProfileInput = {
  fullName: string;
  // undefined = não alterar a foto; null = remover; string = nova URL.
  avatarUrl?: string | null;
};

export async function updateProfile(
  input: UpdateProfileInput
): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const fullName = input.fullName.trim().slice(0, 120);

  const update: { full_name: string | null; avatar_url?: string | null } = {
    full_name: fullName || null,
  };

  if (input.avatarUrl !== undefined) {
    update.avatar_url = input.avatarUrl;
  }

  const { error } = await supabase
    .from("profiles")
    .update(update)
    .eq("id", user.id);

  if (error) {
    console.error("Failed to update profile", error);
    return { ok: false };
  }

  revalidatePath("/dashboard", "layout");

  return { ok: true };
}
