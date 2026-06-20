"use client";

import { Tags } from "lucide-react";
import { deleteCategory, updateCategory } from "@/actions/categories";
import { CategoryColorSelect } from "@/components/categories/category-color-select";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

function EditCategoryForm({ category }: { category: Category }) {
  return (
    <form action={updateCategory}>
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
                <RowActions
                  key={category.updated_at}
                  menuLabel={`Ações de ${category.name}`}
                  editTitle="Editar categoria"
                  editDescription="Atualize o nome e a cor usados nos relatórios."
                  editForm={<EditCategoryForm category={category} />}
                  deleteTitle="Excluir categoria?"
                  deleteDescription={`As transações de “${category.name}” ficarão sem categoria.`}
                  deleteAction={deleteCategory}
                  deleteId={category.id}
                />
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
