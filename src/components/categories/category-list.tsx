"use client";

import { useOptimistic, useTransition, useState } from "react";
import { SquareCheck, Tags, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  bulkDeleteCategoriesByIds,
  deleteCategoryById,
  updateCategory,
  updateCategoryAction,
} from "@/actions/categories";
import { CategoryColorSelect } from "@/components/categories/category-color-select";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { DialogFooter } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RowActions } from "@/components/ui/row-actions";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  categoryTypeLabels,
  categoryTypes,
  type Category,
} from "@/types/category";

type OptimisticAction =
  | { type: "delete"; id: string }
  | { type: "bulk-delete"; ids: string[] };

function EditCategoryForm({
  category,
  onSuccess,
}: {
  category: Category;
  onSuccess?: () => void;
}) {
  const [, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (!onSuccess) return;
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await updateCategoryAction(formData);
      if (result.ok) onSuccess();
      else toast.error(result.inUse ? "Esta categoria já tem lançamentos. Crie outra categoria para usar um tipo diferente." : "Não foi possível atualizar a categoria.");
    });
  }

  return (
    <form
      action={onSuccess ? undefined : updateCategory}
      onSubmit={onSuccess ? handleSubmit : undefined}
    >
      <input type="hidden" name="id" value={category.id} />
      <FieldGroup className="gap-5">
        <Field>
          <FieldLabel htmlFor={`category-name-${category.id}`}>Nome</FieldLabel>
          <Input
            id={`category-name-${category.id}`}
            name="name"
            defaultValue={category.name}
            maxLength={60}
            required
          />
        </Field>
        <Field>
          <FieldLabel>Tipo</FieldLabel>
          <Select name="type" defaultValue={category.type}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {categoryTypes.map((type) => (
                <SelectItem key={type} value={type}>
                  {categoryTypeLabels[type]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel>Cor</FieldLabel>
          <CategoryColorSelect defaultValue={category.color} />
        </Field>
        <DialogFooter>
          <Button type="submit">Salvar alterações</Button>
        </DialogFooter>
      </FieldGroup>
    </form>
  );
}

type TypeFilter = "all" | "expense" | "income";

const typeFilterLabels: Record<TypeFilter, string> = {
  all: "Todas",
  expense: "Saídas",
  income: "Entradas",
};

export function CategoryList({ categories }: { categories: Category[] }) {
  const [, startTransition] = useTransition();
  const [optimisticCategories, dispatchOptimistic] = useOptimistic(
    categories,
    (state, action: OptimisticAction) => {
      if (action.type === "delete")
        return state.filter((c) => c.id !== action.id);
      if (action.type === "bulk-delete") {
        const ids = new Set(action.ids);
        return state.filter((c) => !ids.has(c.id));
      }
      return state;
    }
  );

  const [selectionMode, setSelectionMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");

  const visible =
    typeFilter === "all"
      ? optimisticCategories
      : optimisticCategories.filter((c) => c.type === typeFilter);

  const allSelected = selected.size === visible.length && visible.length > 0;
  const someSelected = selected.size > 0 && !allSelected;

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(visible.map((c) => c.id)));
  }

  function exitSelection() {
    setSelectionMode(false);
    setSelected(new Set());
  }

  function changeFilter(f: TypeFilter) {
    setTypeFilter(f);
    setSelected(new Set());
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      dispatchOptimistic({ type: "delete", id });
      const result = await deleteCategoryById(id);
      if (!result.ok) toast.error("Não foi possível excluir a categoria.");
    });
  }

  function handleBulkDelete() {
    const ids = Array.from(selected);
    setBulkDeleteOpen(false);
    exitSelection();
    startTransition(async () => {
      dispatchOptimistic({ type: "bulk-delete", ids });
      const result = await bulkDeleteCategoriesByIds(ids);
      if (!result.ok) toast.error("Não foi possível excluir as categorias.");
    });
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          {selectionMode ? (
            <>
              <CardTitle className="flex items-center gap-2 text-sm font-normal text-muted-foreground">
                <Checkbox
                  checked={someSelected ? "indeterminate" : allSelected}
                  onCheckedChange={toggleAll}
                />
                {selected.size > 0
                  ? `${selected.size} selecionada${selected.size > 1 ? "s" : ""}`
                  : "Selecionar tudo"}
              </CardTitle>
              <div className="flex items-center gap-1">
                {selected.size > 0 ? (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => setBulkDeleteOpen(true)}
                  >
                    <Trash2 className="size-4" />
                    Excluir {selected.size}
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={exitSelection}
                  aria-label="Cancelar seleção"
                >
                  <X className="size-4" />
                </Button>
              </div>
            </>
          ) : (
            <>
              <CardTitle>Categorias</CardTitle>
              <div className="flex items-center gap-1">
                {optimisticCategories.length > 0 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setSelectionMode(true)}
                    aria-label="Selecionar categorias"
                  >
                    <SquareCheck className="size-4" />
                  </Button>
                ) : null}
                <div className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Tags className="size-4" />
                </div>
              </div>
            </>
          )}
        </CardHeader>
        <CardContent>
          {optimisticCategories.length > 0 && !selectionMode ? (
            <div className="mb-4 flex gap-1 rounded-lg bg-muted p-1">
              {(["all", "expense", "income"] as TypeFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => changeFilter(f)}
                  className={cn(
                    "flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                    typeFilter === f
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {typeFilterLabels[f]}
                </button>
              ))}
            </div>
          ) : null}
          {optimisticCategories.length === 0 ? (
            <div className="flex min-h-44 items-center justify-center rounded-3xl border border-dashed border-border bg-muted/30 px-4 text-center text-sm text-muted-foreground">
              Nenhuma categoria criada.
            </div>
          ) : visible.length === 0 ? (
            <div className="flex min-h-32 items-center justify-center text-sm text-muted-foreground">
              {typeFilter === "expense"
                ? "Nenhuma categoria de saída criada."
                : "Nenhuma categoria de entrada criada."}
            </div>
          ) : (
            <div className="divide-y divide-border">
              {visible.map((category) => (
                <div
                  key={category.id}
                  className="flex items-center gap-3 py-4 first:pt-0 last:pb-0"
                >
                  {selectionMode ? (
                    <Checkbox
                      checked={selected.has(category.id)}
                      onCheckedChange={() => toggleSelect(category.id)}
                      aria-label={`Selecionar ${category.name}`}
                    />
                  ) : null}
                  <span
                    className="size-3 shrink-0 rounded-full"
                    style={{
                      backgroundColor:
                        category.color ?? "var(--muted-foreground)",
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <span className="block truncate font-medium">
                      {category.name}
                    </span>
                    <span
                      className={cn(
                        "text-xs",
                        category.type === "income"
                          ? "text-success"
                          : "text-muted-foreground"
                      )}
                    >
                      {categoryTypeLabels[category.type]}
                    </span>
                  </div>
                  <RowActions
                    menuLabel={`Ações de ${category.name}`}
                    editTitle="Editar categoria"
                    editDescription="Atualize o nome e a cor usados nos relatórios."
                    editForm={(onClose) => (
                      <EditCategoryForm category={category} onSuccess={onClose} />
                    )}
                    deleteTitle="Excluir categoria?"
                    deleteDescription={`As transações de "${category.name}" ficarão sem categoria.`}
                    onDelete={() => handleDelete(category.id)}
                  />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Excluir {selected.size}{" "}
              {selected.size === 1 ? "categoria" : "categorias"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              As transações dessas categorias ficarão sem categoria. Esta ação
              não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive"
              onClick={handleBulkDelete}
            >
              Excluir {selected.size}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
