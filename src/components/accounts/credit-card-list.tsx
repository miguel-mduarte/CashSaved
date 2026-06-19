"use client";

import {
  AlertTriangle,
  CreditCard as CreditCardIcon,
  Pencil,
  Trash2,
} from "lucide-react";
import { deleteCreditCard, updateCreditCard } from "@/actions/accounts";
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
  cardBrandLabels,
  cardBrands,
  type Account,
  type CardBrand,
  type CreditCard,
} from "@/types/account";

function getUtilization(card: CreditCard) {
  const limit = Number(card.credit_limit);
  const used = Number(card.used_amount);
  const available = limit - used;
  const ratio = limit > 0 ? used / limit : used > 0 ? 1 : 0;

  return { limit, used, available, ratio };
}

function utilizationTone(ratio: number) {
  if (ratio >= 1) {
    return {
      bar: "bg-destructive",
      text: "text-destructive",
      label: "Limite estourado",
    };
  }

  if (ratio > 0.8) {
    return {
      bar: "bg-amber-500",
      text: "text-amber-500",
      label: "Utilização alta",
    };
  }

  return { bar: "bg-success", text: "text-success", label: null };
}

function DeleteCreditCardButton({ card }: { card: CreditCard }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="destructive"
          size="icon-sm"
          title="Excluir cartão"
          aria-label={`Excluir ${card.name}`}
        >
          <Trash2 className="size-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir cartão?</AlertDialogTitle>
          <AlertDialogDescription>
            O cartão “{card.name}” será removido permanentemente.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <form action={deleteCreditCard}>
            <input type="hidden" name="id" value={card.id} />
            <AlertDialogAction type="submit" className="bg-destructive">
              Excluir
            </AlertDialogAction>
          </form>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function EditCreditCardDialog({
  card,
  accounts,
}: {
  card: CreditCard;
  accounts: Account[];
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          title="Editar cartão"
          aria-label={`Editar ${card.name}`}
        >
          <Pencil className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar cartão</DialogTitle>
          <DialogDescription>
            Atualize limites, datas e a fatura atual do cartão.
          </DialogDescription>
        </DialogHeader>
        <form action={updateCreditCard}>
          <input type="hidden" name="id" value={card.id} />
          <FieldGroup className="gap-5">
            <Field>
              <FieldLabel htmlFor={`card-name-${card.id}`}>Nome</FieldLabel>
              <Input
                id={`card-name-${card.id}`}
                name="name"
                defaultValue={card.name}
                maxLength={80}
                required
              />
            </Field>

            <Field>
              <FieldLabel>Conta vinculada</FieldLabel>
              <Select name="account_id" defaultValue={card.account_id}>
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
                <FieldLabel htmlFor={`card-bank-${card.id}`}>Banco</FieldLabel>
                <Input
                  id={`card-bank-${card.id}`}
                  name="bank"
                  defaultValue={card.bank ?? ""}
                  maxLength={80}
                />
              </Field>
              <Field>
                <FieldLabel>Bandeira</FieldLabel>
                <Select
                  name="brand"
                  defaultValue={(card.brand as CardBrand) ?? "visa"}
                >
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
                <FieldLabel htmlFor={`card-limit-${card.id}`}>
                  Limite total
                </FieldLabel>
                <Input
                  id={`card-limit-${card.id}`}
                  name="credit_limit"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={String(card.credit_limit)}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor={`card-used-${card.id}`}>
                  Limite utilizado
                </FieldLabel>
                <Input
                  id={`card-used-${card.id}`}
                  name="used_amount"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={String(card.used_amount)}
                  required
                />
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor={`card-closing-${card.id}`}>
                  Dia de fechamento
                </FieldLabel>
                <Input
                  id={`card-closing-${card.id}`}
                  name="closing_day"
                  type="number"
                  min="1"
                  max="31"
                  defaultValue={card.closing_day ?? ""}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor={`card-due-${card.id}`}>
                  Dia de vencimento
                </FieldLabel>
                <Input
                  id={`card-due-${card.id}`}
                  name="due_day"
                  type="number"
                  min="1"
                  max="31"
                  defaultValue={card.due_day ?? ""}
                  required
                />
              </Field>
            </div>

            <Field>
              <FieldLabel>Cor</FieldLabel>
              <AccountColorSelect defaultValue={card.color} />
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

export function CreditCardList({
  cards,
  accounts,
}: {
  cards: CreditCard[];
  accounts: Account[];
}) {
  const accountById = new Map(accounts.map((account) => [account.id, account]));

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Cartões de crédito</CardTitle>
        <div className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <CreditCardIcon className="size-4" />
        </div>
      </CardHeader>
      <CardContent>
        {cards.length === 0 ? (
          <div className="flex min-h-44 items-center justify-center rounded-3xl border border-dashed border-border bg-muted/30 px-4 text-center text-sm text-muted-foreground">
            Nenhum cartão cadastrado.
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {cards.map((card) => {
              const { limit, used, available, ratio } = getUtilization(card);
              const tone = utilizationTone(ratio);
              const percent = Math.round(ratio * 100);
              const account = accountById.get(card.account_id);

              return (
                <div
                  key={card.id}
                  className="rounded-3xl border border-border bg-muted/20 p-4"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className="mt-0.5 size-9 shrink-0 rounded-full"
                      style={{
                        backgroundColor:
                          card.color ?? "var(--muted-foreground)",
                      }}
                      aria-hidden
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{card.name}</div>
                      <div className="truncate text-xs text-muted-foreground">
                        {[
                          account?.name,
                          card.bank,
                          card.brand ? cardBrandLabels[card.brand] : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <EditCreditCardDialog card={card} accounts={accounts} />
                      <DeleteCreditCardButton card={card} />
                    </div>
                  </div>

                  <div className="mt-4 flex items-end justify-between gap-3 text-sm">
                    <div>
                      <div className="text-xs text-muted-foreground">
                        Utilizado
                      </div>
                      <div className={`font-semibold ${tone.text}`}>
                        {formatCurrency(used)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-muted-foreground">
                        Disponível
                      </div>
                      <div className="font-semibold">
                        {formatCurrency(Math.max(available, 0))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-border">
                    <div
                      className={`h-full rounded-full transition-all ${tone.bar}`}
                      style={{ width: `${Math.min(percent, 100)}%` }}
                    />
                  </div>

                  <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                    <span>Limite {formatCurrency(limit)}</span>
                    <span className={tone.label ? tone.text : undefined}>
                      {tone.label ? (
                        <span className="inline-flex items-center gap-1">
                          <AlertTriangle className="size-3" />
                          {tone.label} · {percent}%
                        </span>
                      ) : (
                        `${percent}% utilizado`
                      )}
                    </span>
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
