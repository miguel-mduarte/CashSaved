import { Plus } from "lucide-react";
import { createCategory } from "@/actions/categories";
import { CategoryColorSelect } from "@/components/categories/category-color-select";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function CategoryForm() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Nova categoria</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={createCategory}>
          <FieldGroup className="gap-5">
            <Field>
              <FieldLabel htmlFor="category-name">Nome</FieldLabel>
              <Input
                id="category-name"
                name="name"
                maxLength={60}
                placeholder="Ex: Alimentação"
                required
              />
            </Field>
            <Field>
              <FieldLabel>Cor</FieldLabel>
              <CategoryColorSelect />
            </Field>
            <Button type="submit" className="w-full sm:w-fit">
              <Plus className="size-4" />
              Criar categoria
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
