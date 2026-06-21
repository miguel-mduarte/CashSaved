"use client";

import { useOptimistic, useTransition, useState } from "react";
import {
  AlertTriangle,
  CreditCard as CreditCardIcon,
  SquareCheck,
  Trash2,
  X,
} from "lucide-react";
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
  bulkDeleteCreditCardsByIds,
  deleteCreditCardById,
  updateCreditCard,
  updateCreditCardAction,
} from "@/actions/accounts";
import { AccountColorSelect } from "@/components/accounts/account-color-select";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { DialogFooter } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Input } from "@/components/ui/input";
import { RowActions } from "@/components/ui/row-actions";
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

type OptimisticAction =
  | { type: "delete"; id: string }
  | { type: "bulk-delete"; ids: string[] };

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

function EditCreditCardForm({
  card,
  accounts,
  onSuccess,
}: {
  card: CreditCard;
  accounts: Account[];
  onSuccess?: () => void;
}) {
  const [, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (!onSuccess) return;
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    onSuccess();
    startTransition(async () => {
      const result = await updateCreditCardAction(formData);
      if (!result.ok) toast.error("Não foi possível atualizar o cartão.");
    });
  }

  return (
    <form
      action={onSuccess ? undefined : updateCreditCard}
      onSubmit={onSuccess ? handleSubmit : undefined}
    >
      <input type="hidden" name="id" value={card.id} />
      <FieldGroup className="gap-5">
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

        <Field>
          <FieldLabel htmlFor={`card-name-${card.id}`}>
            Apelido{" "}
            <span className="font-normal text-muted-foreground">
              · opcional
            </span>
          </FieldLabel>
          <Input
            id={`card-name-${card.id}`}
            name="name"
            defaultValue={card.name}
            maxLength={80}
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
                  {account.bank ?? account.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor={`card-limit-${card.id}`}>
              Limite total
            </FieldLabel>
            <CurrencyInput
              id={`card-limit-${card.id}`}
              name="credit_limit"
              defaultValue={Number(card.credit_limit)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={`card-used-${card.id}`}>
              Limite utilizado
            </FieldLabel>
            <CurrencyInput
              id={`card-used-${card.id}`}
              name="used_amount"
              defaultValue={Number(card.used_amount)}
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
  );
}

export function CreditCardList({
  cards,
  accounts,
}: {
  cards: CreditCard[];
  accounts: Account[];
}) {
  const [, startTransition] = useTransition();
  const [optimisticCards, dispatchOptimistic] = useOptimistic(
    cards,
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

  const accountById = new Map(accounts.map((account) => [account.id, account]));
  const allSelected =
    selected.size === optimisticCards.length && optimisticCards.length > 0;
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
    setSelected(
      allSelected ? new Set() : new Set(optimisticCards.map((c) => c.id))
    );
  }

  function exitSelection() {
    setSelectionMode(false);
    setSelected(new Set());
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      dispatchOptimistic({ type: "delete", id });
      const result = await deleteCreditCardById(id);
      if (!result.ok) toast.error("Não foi possível excluir o cartão.");
    });
  }

  function handleBulkDelete() {
    const ids = Array.from(selected);
    setBulkDeleteOpen(false);
    exitSelection();
    startTransition(async () => {
      dispatchOptimistic({ type: "bulk-delete", ids });
      const result = await bulkDeleteCreditCardsByIds(ids);
      if (!result.ok) toast.error("Não foi possível excluir os cartões.");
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
                  ? `${selected.size} selecionado${selected.size > 1 ? "s" : ""}`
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
              <CardTitle>Cartões de crédito</CardTitle>
              <div className="flex items-center gap-1">
                {optimisticCards.length > 0 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setSelectionMode(true)}
                    aria-label="Selecionar cartões"
                  >
                    <SquareCheck className="size-4" />
                  </Button>
                ) : null}
                <div className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <CreditCardIcon className="size-4" />
                </div>
              </div>
            </>
          )}
        </CardHeader>
        <CardContent>
          {optimisticCards.length === 0 ? (
            <div className="flex min-h-44 items-center justify-center rounded-3xl border border-dashed border-border bg-muted/30 px-4 text-center text-sm text-muted-foreground">
              Nenhum cartão cadastrado.
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {optimisticCards.map((card) => {
                const { limit, used, available, ratio } = getUtilization(card);
                const tone = utilizationTone(ratio);
                const percent = Math.round(ratio * 100);
                const account = accountById.get(card.account_id);
                const isSelected = selected.has(card.id);

                return (
                  <div
                    key={card.id}
                    className="rounded-3xl border border-border bg-muted/20 p-4"
                  >
                    <div className="flex items-start gap-3">
                      {selectionMode ? (
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleSelect(card.id)}
                          aria-label={`Selecionar ${card.name}`}
                          className="mt-0.5"
                        />
                      ) : null}
                      <span
                        className="mt-0.5 size-9 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            card.color ?? "var(--muted-foreground)",
                        }}
                        aria-hidden
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">
                          {card.bank ?? card.name}
                        </div>
                        <div className="truncate text-xs text-muted-foreground">
                          {[
                            card.bank && card.name !== card.bank
                              ? card.name
                              : null,
                            account
                              ? (account.bank ?? account.name)
                              : null,
                            card.brand ? cardBrandLabels[card.brand] : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </div>
                      </div>
                      <RowActions
                        menuLabel={`Ações de ${card.name}`}
                        editTitle="Editar cartão"
                        editDescription="Atualize limites, datas e a fatura atual do cartão."
                        editForm={(onClose) => (
                          <EditCreditCardForm
                            card={card}
                            accounts={accounts}
                            onSuccess={onClose}
                          />
                        )}
                        deleteTitle="Excluir cartão?"
                        deleteDescription={`O cartão "${card.name}" será removido permanentemente.`}
                        onDelete={() => handleDelete(card.id)}
                      />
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

      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Excluir {selected.size}{" "}
              {selected.size === 1 ? "cartão" : "cartões"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              As transações vinculadas ficarão sem cartão. Esta ação não pode
              ser desfeita.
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
