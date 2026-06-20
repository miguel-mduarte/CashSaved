"use client";

import { Landmark, Pencil, Trash2 } from "lucide-react";
import { deleteAccount, updateAccount } from "@/actions/accounts";
import { AccountColorSelect } from "@/components/accounts/account-color-select";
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
import { CurrencyInput } from "@/components/ui/currency-input";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/lib/formatters";
import {
  accountTypeLabels,
  accountTypes,
  type Account,
} from "@/types/account";

function DeleteAccountButton({ account }: { account: Account }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="destructive"
          size="icon-sm"
          title="Excluir conta"
          aria-label={`Excluir ${account.name}`}
        >
          <Trash2 className="size-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir conta?</AlertDialogTitle>
          <AlertDialogDescription>
            A conta “{account.name}” será removida permanentemente.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <form action={deleteAccount}>
            <input type="hidden" name="id" value={account.id} />
            <AlertDialogAction type="submit" className="bg-destructive">
              Excluir
            </AlertDialogAction>
          </form>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function EditAccountDialog({ account }: { account: Account }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          title="Editar conta"
          aria-label={`Editar ${account.name}`}
        >
          <Pencil className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar conta</DialogTitle>
          <DialogDescription>
            Atualize os dados e o saldo inicial da conta.
          </DialogDescription>
        </DialogHeader>
        <form action={updateAccount}>
          <input type="hidden" name="id" value={account.id} />
          <FieldGroup className="gap-5">
            <Field>
              <FieldLabel htmlFor={`account-name-${account.id}`}>
                Nome
              </FieldLabel>
              <Input
                id={`account-name-${account.id}`}
                name="name"
                defaultValue={account.name}
                maxLength={80}
                required
              />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor={`account-bank-${account.id}`}>
                  Banco
                </FieldLabel>
                <Input
                  id={`account-bank-${account.id}`}
                  name="bank"
                  defaultValue={account.bank ?? ""}
                  maxLength={80}
                />
              </Field>
              <Field>
                <FieldLabel>Tipo</FieldLabel>
                <Select name="type" defaultValue={account.type}>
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
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor={`account-balance-${account.id}`}>
                  Saldo inicial
                </FieldLabel>
                <CurrencyInput
                  id={`account-balance-${account.id}`}
                  name="initial_balance"
                  allowNegative
                  defaultValue={Number(account.initial_balance)}
                />
              </Field>
              <Field>
                <FieldLabel>Cor</FieldLabel>
                <AccountColorSelect defaultValue={account.color} />
              </Field>
            </div>

            <DialogFooter>
              <Button type="submit">Salvar alterações</Button>
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AccountList({ accounts }: { accounts: Account[] }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Contas bancárias</CardTitle>
        <div className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Landmark className="size-4" />
        </div>
      </CardHeader>
      <CardContent>
        {accounts.length === 0 ? (
          <div className="flex min-h-44 items-center justify-center rounded-3xl border border-dashed border-border bg-muted/30 px-4 text-center text-sm text-muted-foreground">
            Nenhuma conta cadastrada.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {accounts.map((account) => {
              const balance = Number(account.initial_balance);
              const isNegative = balance < 0;

              return (
                <div
                  key={account.id}
                  className="flex items-center gap-3 py-4 first:pt-0 last:pb-0"
                >
                  <span
                    className="size-9 shrink-0 rounded-full"
                    style={{
                      backgroundColor:
                        account.color ?? "var(--muted-foreground)",
                    }}
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{account.name}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {[account.bank, accountTypeLabels[account.type]]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </div>
                  <div className="text-right">
                    <div
                      className={
                        isNegative
                          ? "font-semibold text-destructive"
                          : "font-semibold"
                      }
                    >
                      {formatCurrency(balance)}
                    </div>
                    <div className="text-xs text-muted-foreground">Saldo</div>
                  </div>
                  <div className="flex items-center gap-1">
                    <EditAccountDialog account={account} />
                    <DeleteAccountButton account={account} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
