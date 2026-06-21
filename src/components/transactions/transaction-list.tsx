"use client";

import { useOptimistic, useTransition, useState } from "react";
import { SquareCheck, Trash2, TrendingDown, TrendingUp, X } from "lucide-react";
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
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  bulkDeleteTransactionsByIds,
  deleteTransactionById,
} from "@/actions/transactions";
import { EditTransactionForm } from "@/components/transactions/edit-transaction-form";
import { TransactionFilterButton } from "@/components/transactions/transaction-filter-button";
import { RowActions } from "@/components/ui/row-actions";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { Account, CreditCard } from "@/types/account";
import type { Category } from "@/types/category";
import type {
  Transaction,
  TransactionFilterType,
} from "@/types/transaction";

type OptimisticAction =
  | { type: "delete"; id: string }
  | { type: "bulk-delete"; ids: string[] };

export function TransactionList({
  transactions,
  categories,
  accounts,
  cards,
  filterType,
  from,
  to,
  category,
}: {
  transactions: Transaction[];
  categories: Category[];
  accounts: Account[];
  cards: CreditCard[];
  filterType: TransactionFilterType;
  from: string;
  to: string;
  category: string;
}) {
  const [, startTransition] = useTransition();
  const [optimisticTransactions, dispatchOptimistic] = useOptimistic(
    transactions,
    (state, action: OptimisticAction) => {
      if (action.type === "delete") {
        return state.filter((t) => t.id !== action.id);
      }
      if (action.type === "bulk-delete") {
        const ids = new Set(action.ids);
        return state.filter((t) => !ids.has(t.id));
      }
      return state;
    }
  );

  const [selectionMode, setSelectionMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const hasActiveFilters =
    filterType !== "all" || Boolean(from) || Boolean(to) || Boolean(category);
  const categoryById = new Map(
    categories.map((cat) => [cat.id, cat])
  );
  const accountById = new Map(accounts.map((account) => [account.id, account]));
  const cardById = new Map(cards.map((card) => [card.id, card]));
  const allSelected =
    selected.size === optimisticTransactions.length &&
    optimisticTransactions.length > 0;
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
      allSelected
        ? new Set()
        : new Set(optimisticTransactions.map((t) => t.id))
    );
  }

  function exitSelection() {
    setSelectionMode(false);
    setSelected(new Set());
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      dispatchOptimistic({ type: "delete", id });
      const result = await deleteTransactionById(id);
      if (!result.ok) toast.error("Não foi possível excluir a transação.");
    });
  }

  function handleBulkDelete() {
    const ids = Array.from(selected);
    setBulkDeleteOpen(false);
    exitSelection();
    startTransition(async () => {
      dispatchOptimistic({ type: "bulk-delete", ids });
      const result = await bulkDeleteTransactionsByIds(ids);
      if (!result.ok) toast.error("Não foi possível excluir as transações.");
    });
  }

  return (
    <>
      <Card>
        <CardHeader>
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
              <CardAction>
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
              </CardAction>
            </>
          ) : (
            <>
              <CardTitle>Todas as transações</CardTitle>
              <CardAction>
                <div className="flex items-center gap-1">
                  {optimisticTransactions.length > 0 ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setSelectionMode(true)}
                      aria-label="Selecionar transações"
                    >
                      <SquareCheck className="size-4" />
                    </Button>
                  ) : null}
                  <TransactionFilterButton
                    type={filterType}
                    from={from}
                    to={to}
                    category={category}
                    categories={categories}
                    active={hasActiveFilters}
                  />
                </div>
              </CardAction>
            </>
          )}
        </CardHeader>
        <CardContent>
          {optimisticTransactions.length === 0 ? (
            <div className="flex min-h-44 items-center justify-center rounded-3xl border border-dashed border-border bg-muted/30 px-4 text-center text-sm text-muted-foreground">
              Nenhuma transação registrada.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {optimisticTransactions.map((transaction) => {
                const isIncome = transaction.type === "income";
                const Icon = isIncome ? TrendingUp : TrendingDown;
                const cat = transaction.category_id
                  ? categoryById.get(transaction.category_id)
                  : null;
                const source = transaction.account_id
                  ? accountById.get(transaction.account_id)
                  : transaction.credit_card_id
                    ? cardById.get(transaction.credit_card_id)
                    : null;
                const isSelected = selected.has(transaction.id);

                return (
                  <div
                    key={transaction.id}
                    className="flex items-center gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    {selectionMode ? (
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleSelect(transaction.id)}
                        aria-label={`Selecionar ${transaction.title}`}
                      />
                    ) : null}

                    <div
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-full",
                        isIncome
                          ? "bg-success/10 text-success"
                          : "bg-destructive/10 text-destructive"
                      )}
                    >
                      <Icon className="size-4" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">
                        {transaction.title}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                        <span>{formatDate(transaction.transaction_date)}</span>
                        <span>{cat?.name ?? "Sem categoria"}</span>
                        {source ? (
                          <span
                            className="inline-flex items-center rounded-2xl px-2 py-0.5 text-[10px] font-medium"
                            style={
                              source.color
                                ? {
                                    backgroundColor: source.color,
                                    color: "#ffffff",
                                  }
                                : {
                                    backgroundColor: "var(--muted)",
                                    color: "var(--muted-foreground)",
                                  }
                            }
                          >
                            {source.bank ?? source.name}
                          </span>
                        ) : null}
                        {transaction.description ? (
                          <span className="truncate">
                            {transaction.description}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <div
                        className={cn(
                          "text-sm font-semibold",
                          isIncome ? "text-success" : "text-destructive"
                        )}
                      >
                        {isIncome ? "+" : "-"}
                        {formatCurrency(transaction.amount)}
                      </div>
                      <RowActions
                        menuLabel={`Ações de ${transaction.title}`}
                        editTitle="Editar transação"
                        editDescription="Atualize os dados financeiros deste lançamento."
                        editForm={(onClose) => (
                          <EditTransactionForm
                            transaction={transaction}
                            categories={categories}
                            accounts={accounts}
                            cards={cards}
                            onSuccess={onClose}
                          />
                        )}
                        deleteTitle="Excluir transação?"
                        deleteDescription={`"${transaction.title}" será removida permanentemente.`}
                        onDelete={() => handleDelete(transaction.id)}
                      />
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
              {selected.size === 1 ? "transação" : "transações"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita.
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
