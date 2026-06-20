import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

type GoogleMetadata = {
  full_name?: string;
  name?: string;
  avatar_url?: string;
  picture?: string;
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const metadata = user.user_metadata as GoogleMetadata;

  // A tabela profiles é a fonte de verdade do nome/foto (editáveis pelo usuário);
  // o metadata do OAuth é só fallback no primeiro acesso.
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <DashboardShell
      user={{
        id: user.id,
        email: user.email ?? "",
        name: profile?.full_name ?? metadata.full_name ?? metadata.name ?? null,
        avatarUrl:
          profile?.avatar_url ?? metadata.avatar_url ?? metadata.picture ?? null,
        createdAt: user.created_at ?? null,
      }}
    >
      {children}
    </DashboardShell>
  );
}
