import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <main className="p-8">
        <h1 className="text-2xl font-bold">
            Bem-vindo, {user.email}
        </h1>
        <form
            action={async () => {
                "use server";

                const supabase = await createClient();

                await supabase.auth.signOut();

                redirect("/login");
            }}
        >
            <button className="mt-4 rounded-xl border px-4 py-2">
                Sair
            </button>
        </form>
    </main>
  );
}