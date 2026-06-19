import { redirect } from "next/navigation";
import { CategoryForm } from "@/components/categories/category-form";
import { CategoryList } from "@/components/categories/category-list";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/types/category";

type CategoriesPageProps = {
  searchParams?: Promise<{
    status?: string;
  }>;
};

const statusMessages: Record<string, string> = {
  created: "Categoria criada com sucesso.",
  updated: "Categoria atualizada com sucesso.",
  deleted: "Categoria excluída com sucesso.",
  invalid: "Revise os campos e tente novamente.",
  "not-found": "Categoria não encontrada.",
  error: "Não foi possível concluir a operação agora.",
};

export default async function CategoriesPage({
  searchParams,
}: CategoriesPageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data } = await supabase
    .from("categories")
    .select("id, user_id, name, color, type, created_at, updated_at")
    .eq("user_id", user.id)
    .order("name");

  const categories = (data ?? []) as Category[];
  const statusMessage = params?.status
    ? statusMessages[params.status]
    : undefined;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Categorias</h1>
        <p className="text-sm text-muted-foreground">
          Organize suas transações e acompanhe onde seu dinheiro é usado.
        </p>
      </div>

      {statusMessage ? (
        <div className="rounded-3xl border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          {statusMessage}
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(320px,420px)_1fr]">
        <CategoryForm />
        <CategoryList categories={categories} />
      </div>
    </div>
  );
}
