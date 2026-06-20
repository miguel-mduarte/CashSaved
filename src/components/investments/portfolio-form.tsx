import { BriefcaseBusiness, Plus } from "lucide-react";
import { createPortfolio } from "@/actions/investments";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function PortfolioForm({ embedded = false }: { embedded?: boolean }) {
  const formContent = (
    <form action={createPortfolio}>
          <FieldGroup className="gap-5">
            <Field>
              <FieldLabel htmlFor="portfolio-name">Nome</FieldLabel>
              <Input
                id="portfolio-name"
                name="name"
                maxLength={80}
                placeholder="Ex: Longo prazo"
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="portfolio-description">
                Descrição
              </FieldLabel>
              <Textarea
                id="portfolio-description"
                name="description"
                rows={3}
                placeholder="Objetivo opcional da carteira"
              />
            </Field>
            <Button type="submit" className="w-full sm:w-fit">
              <Plus className="size-4" />
              Criar carteira
            </Button>
          </FieldGroup>
        </form>
  );

  if (embedded) {
    return formContent;
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Nova carteira</CardTitle>
        <div className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <BriefcaseBusiness className="size-4" />
        </div>
      </CardHeader>
      <CardContent>{formContent}</CardContent>
    </Card>
  );
}
