"use client";
import { Opening } from "@/components/accounts/opening";

import { useOptimistic, useTransition, useState } from "react";
import { Landmark, SquareCheck, Trash2, X } from "lucide-react";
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
  bulkDeleteAccountsByIds,
  deleteAccountById,
  updateAccount,
  updateAccountAction,
} from "@/actions/accounts";
import { BankPicker } from "@/components/accounts/bank-picker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { accountTypeLabels, accountTypes, type Account } from "@/types/account";

type OptimisticAction =
  { type: "delete"; id: string } | { type: "bulk-delete"; ids: string[] };

function EditAccountForm({
  account,
  onSuccess,
}: {
  account: Account;
  onSuccess?: () => void;
}) {
  const [, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (!onSuccess) return;
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    onSuccess();
    startTransition(async () => {
      const result = await updateAccountAction(formData);
      if (!result.ok) toast.error("Não foi possível atualizar a conta.");
    });
  }

  return (
    <form
      action={onSuccess ? undefined : updateAccount}
      onSubmit={onSuccess ? handleSubmit : undefined}
    >
      <input type="hidden" name="id" value={account.id} />
      <FieldGroup className="gap-5">
        <BankPicker
          defaultBank={account.bank ?? ""}
          defaultColor={account.color}
        />

        <div className="grid gap-5 sm:grid-cols-2">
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
            <Opening date={account.opening_date} />
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor={`account-name-${account.id}`}>
            Apelido{" "}
            <span className="font-normal text-muted-foreground">
              · opcional
            </span>
          </FieldLabel>
          <Input
            id={`account-name-${account.id}`}
            name="name"
            defaultValue={account.name}
            maxLength={80}
          />
        </Field>

        <DialogFooter>
          <Button type="submit">Salvar alterações</Button>
        </DialogFooter>
      </FieldGroup>
    </form>
  );
}

export function AccountList({ accounts }: { accounts: Account[] }) {
  const [, startTransition] = useTransition();
  const [optimisticAccounts, dispatchOptimistic] = useOptimistic(
    accounts,
    (state, action: OptimisticAction) => {
      if (action.type === "delete")
        return state.filter((a) => a.id !== action.id);
      if (action.type === "bulk-delete") {
        const ids = new Set(action.ids);
        return state.filter((a) => !ids.has(a.id));
      }
      return state;
    }
  );

  const [selectionMode, setSelectionMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const allSelected =
    selected.size === optimisticAccounts.length &&
    optimisticAccounts.length > 0;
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
      allSelected ? new Set() : new Set(optimisticAccounts.map((a) => a.id))
    );
  }

  function exitSelection() {
    setSelectionMode(false);
    setSelected(new Set());
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      dispatchOptimistic({ type: "delete", id });
      const result = await deleteAccountById(id);
      if (!result.ok) toast.error("Não foi possível excluir a conta.");
    });
  }

  function handleBulkDelete() {
    const ids = Array.from(selected);
    setBulkDeleteOpen(false);
    exitSelection();
    startTransition(async () => {
      dispatchOptimistic({ type: "bulk-delete", ids });
      const result = await bulkDeleteAccountsByIds(ids);
      if (!result.ok) toast.error("Não foi possível excluir as contas.");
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
              <CardTitle>Contas bancárias</CardTitle>
              <div className="flex items-center gap-1">
                {optimisticAccounts.length > 0 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setSelectionMode(true)}
                    aria-label="Selecionar contas"
                  >
                    <SquareCheck className="size-4" />
                  </Button>
                ) : null}
                <div className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Landmark className="size-4" />
                </div>
              </div>
            </>
          )}
        </CardHeader>
        <CardContent>
          {optimisticAccounts.length === 0 ? (
            <div className="flex min-h-44 items-center justify-center rounded-3xl border border-dashed border-border bg-muted/30 px-4 text-center text-sm text-muted-foreground">
              Nenhuma conta cadastrada.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {optimisticAccounts.map((account) => {
                const balance = account.currentBalance;
                const isNegative = balance != null && balance < 0;

                return (
                  <div
                    key={account.id}
                    className="flex items-center gap-3 py-4 first:pt-0 last:pb-0"
                  >
                    {selectionMode ? (
                      <Checkbox
                        checked={selected.has(account.id)}
                        onCheckedChange={() => toggleSelect(account.id)}
                        aria-label={`Selecionar ${account.name}`}
                      />
                    ) : null}
                    <span
                      className="size-9 shrink-0 rounded-full"
                      style={{
                        backgroundColor:
                          account.color ?? "var(--muted-foreground)",
                      }}
                      aria-hidden
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">
                        {account.bank ?? account.name}
                      </div>
                      <div className="truncate text-xs text-muted-foreground">
                        {[
                          account.bank && account.name !== account.bank
                            ? account.name
                            : null,
                          accountTypeLabels[account.type],
                        ]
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
                        {balance == null ? "Pendente" : formatCurrency(balance)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Saldo atual
                      </div>
                    </div>
                    <RowActions
                      menuLabel={`Ações de ${account.name}`}
                      editTitle="Editar conta"
                      editDescription="Atualize os dados e o saldo inicial da conta."
                      editForm={(onClose) => (
                        <EditAccountForm
                          account={account}
                          onSuccess={onClose}
                        />
                      )}
                      deleteTitle="Excluir conta?"
                      deleteDescription={`A conta "${account.name}" será removida permanentemente.`}
                      onDelete={() => handleDelete(account.id)}
                    />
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
              Excluir {selected.size} {selected.size === 1 ? "conta" : "contas"}
              ?
            </AlertDialogTitle>
            <AlertDialogDescription>
              As transações vinculadas ficarão sem conta. Esta ação não pode ser
              desfeita.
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
