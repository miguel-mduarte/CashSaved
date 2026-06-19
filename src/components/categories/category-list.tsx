"use client";

import { Pencil, Tags, Trash2 } from "lucide-react";
import {
  deleteCategory,
  updateCategory,
} from "@/actions/categories";
import { CategoryColorSelect } from "@/components/categories/category-color-select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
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

function DeleteCategoryButton({ category }: { category: Category }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="destructive"
          size="icon-sm"
          title="Excluir categoria"
          aria-label={`Excluir ${category.name}`}
        >
          <Trash2 className="size-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir categoria?</AlertDialogTitle>
          <AlertDialogDescription>
            As transações de “{category.name}” ficarão sem categoria.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <form action={deleteCategory}>
            <input type="hidden" name="id" value={category.id} />
            <AlertDialogAction type="submit" className="bg-destructive">
              Excluir
            </AlertDialogAction>
          </form>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function EditCategoryDialog({ category }: { category: Category }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          title="Editar categoria"
          aria-label={`Editar ${category.name}`}
        >
          <Pencil className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar categoria</DialogTitle>
          <DialogDescription>
            Atualize o nome e a cor usados nos relatórios.
          </DialogDescription>
        </DialogHeader>
        <form action={updateCategory}>
          <input type="hidden" name="id" value={category.id} />
          <FieldGroup className="gap-5">
            <Field>
              <FieldLabel htmlFor={`category-name-${category.id}`}>
                Nome
              </FieldLabel>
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
      </DialogContent>
    </Dialog>
  );
}

export function CategoryList({ categories }: { categories: Category[] }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Categorias</CardTitle>
        <div className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Tags className="size-4" />
        </div>
      </CardHeader>
      <CardContent>
        {categories.length === 0 ? (
          <div className="flex min-h-44 items-center justify-center rounded-3xl border border-dashed border-border bg-muted/30 px-4 text-center text-sm text-muted-foreground">
            Nenhuma categoria criada.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {categories.map((category) => (
              <div
                key={category.id}
                className="flex items-center gap-3 py-4 first:pt-0 last:pb-0"
              >
                <span
                  className="size-3 shrink-0 rounded-full"
                  style={{
                    backgroundColor: category.color ?? "var(--muted-foreground)",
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
                <div className="flex items-center gap-1">
                  <EditCategoryDialog category={category} />
                  <DeleteCategoryButton category={category} />
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
