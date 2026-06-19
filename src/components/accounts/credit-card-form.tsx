import { CreditCard as CreditCardIcon, Plus } from "lucide-react";
import { createCreditCard } from "@/actions/accounts";
import { AccountColorSelect } from "@/components/accounts/account-color-select";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { type Account, cardBrandLabels, cardBrands } from "@/types/account";

export function CreditCardForm({ accounts }: { accounts: Account[] }) {
  const disabled = accounts.length === 0;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Novo cartão</CardTitle>
        <div className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <CreditCardIcon className="size-4" />
        </div>
      </CardHeader>
      <CardContent>
        {disabled ? (
          <div className="rounded-3xl border border-dashed border-border bg-muted/30 px-4 py-6 text-center text-sm text-muted-foreground">
            Crie uma conta antes de cadastrar um cartão.
          </div>
        ) : (
          <form action={createCreditCard}>
            <FieldGroup className="gap-5">
              <Field>
                <FieldLabel htmlFor="card-name">Nome</FieldLabel>
                <Input
                  id="card-name"
                  name="name"
                  maxLength={80}
                  placeholder="Ex: Cartão Platinum"
                  required
                />
              </Field>

              <Field>
                <FieldLabel>Conta vinculada</FieldLabel>
                <Select name="account_id" defaultValue={accounts[0].id}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a conta" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.map((account) => (
                      <SelectItem key={account.id} value={account.id}>
                        {account.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="card-bank">Banco</FieldLabel>
                  <Input
                    id="card-bank"
                    name="bank"
                    maxLength={80}
                    placeholder="Ex: Itaú"
                  />
                </Field>
                <Field>
                  <FieldLabel>Bandeira</FieldLabel>
                  <Select name="brand" defaultValue="visa">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {cardBrands.map((brand) => (
                        <SelectItem key={brand} value={brand}>
                          {cardBrandLabels[brand]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="card-limit">Limite total</FieldLabel>
                  <Input
                    id="card-limit"
                    name="credit_limit"
                    type="number"
                    min="0"
                    step="0.01"
                    defaultValue="0"
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="card-used">Limite utilizado</FieldLabel>
                  <Input
                    id="card-used"
                    name="used_amount"
                    type="number"
                    min="0"
                    step="0.01"
                    defaultValue="0"
                    required
                  />
                </Field>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="card-closing">
                    Dia de fechamento
                  </FieldLabel>
                  <Input
                    id="card-closing"
                    name="closing_day"
                    type="number"
                    min="1"
                    max="31"
                    placeholder="Ex: 5"
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="card-due">Dia de vencimento</FieldLabel>
                  <Input
                    id="card-due"
                    name="due_day"
                    type="number"
                    min="1"
                    max="31"
                    placeholder="Ex: 12"
                    required
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel>Cor</FieldLabel>
                <AccountColorSelect />
              </Field>

              <Button type="submit" className="w-full sm:w-fit">
                <Plus className="size-4" />
                Criar cartão
              </Button>
            </FieldGroup>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
