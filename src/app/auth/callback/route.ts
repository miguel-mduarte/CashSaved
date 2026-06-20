import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);

  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();

    const { error: exchangeError } =
      await supabase.auth.exchangeCodeForSession(code);

    if (!exchangeError) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        // ignoreDuplicates: só preenche no primeiro login. Em logins seguintes
        // o perfil existente é mantido, preservando nome/foto editados pelo usuário.
        const { error: profileError } = await supabase
          .from("profiles")
          .upsert(
            {
              id: user.id,
              full_name: user.user_metadata.full_name ?? null,
              avatar_url: user.user_metadata.avatar_url ?? null,
            },
            { onConflict: "id", ignoreDuplicates: true }
          );

        if (profileError) {
          console.error("Failed to sync user profile", profileError);
        }
      }
    }
  }

  return NextResponse.redirect(`${origin}/dashboard`);
}
