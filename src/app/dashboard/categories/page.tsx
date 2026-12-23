import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { CategoryForm } from "@/components/categories/category-form";
import { CategoryList } from "@/components/categories/category-list";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/ui/form-dialog";
import { StatusBanner } from "@/components/ui/status-banner";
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
  "bulk-deleted": "Categorias excluídas com sucesso.",
  invalid: "Revise os campos e tente novamente.",
  "not-found": "Categoria não encontrada.",
  "in-use": "Esta categoria já tem lançamentos. Crie outra categoria para usar um tipo diferente.",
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
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Categorias</h1>
          <p className="text-sm text-muted-foreground">
            Organize suas transações e acompanhe onde seu dinheiro é usado.
          </p>
        </div>
        <FormDialog
          title="Nova categoria"
          description="Crie uma categoria para classificar receitas ou despesas."
          trigger={
            <Button className="w-full sm:w-auto">
              <Plus className="size-4" />
              Nova categoria
            </Button>
          }
        >
          <CategoryForm embedded />
        </FormDialog>
      </div>

      <StatusBanner message={statusMessage} />

      <CategoryList categories={categories} />
    </div>
  );
}
