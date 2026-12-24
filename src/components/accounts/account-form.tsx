import { Opening } from "@/components/accounts/opening";
import { Plus, Wallet } from "lucide-react";
import { createAccount } from "@/actions/accounts";
import { BankPicker } from "@/components/accounts/bank-picker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { accountTypeLabels, accountTypes } from "@/types/account";

export function AccountForm({ embedded = false }: { embedded?: boolean }) {
  const formContent = (
    <form action={createAccount}>
      <FieldGroup className="gap-5">
        <BankPicker />

        <div className="grid gap-5 sm:grid-cols-2">
          <Field>
            <FieldLabel>Tipo</FieldLabel>
            <Select name="type" defaultValue="checking">
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {accountTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {accountTypeLabels[type]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor="account-balance">Saldo inicial</FieldLabel>
            <CurrencyInput
              id="account-balance"
              name="initial_balance"
              allowNegative
            />
          </Field>
          <Field>
            <Opening />
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="account-name">
            Apelido{" "}
            <span className="font-normal text-muted-foreground">
              · opcional
            </span>
          </FieldLabel>
          <Input
            id="account-name"
            name="name"
            maxLength={80}
            placeholder="Ex: conta principal, poupança…"
          />
        </Field>

        <Button type="submit" className="w-full sm:w-fit">
          <Plus className="size-4" />
          Criar conta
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
        <CardTitle>Nova conta</CardTitle>
        <div className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Wallet className="size-4" />
        </div>
      </CardHeader>
      <CardContent>{formContent}</CardContent>
    </Card>
  );
}
