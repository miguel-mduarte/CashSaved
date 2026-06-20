import { TrendingDown, TrendingUp } from "lucide-react";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { deleteTransaction } from "@/actions/transactions";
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

export function TransactionList({
  transactions,
  categories,
  accounts,
  cards,
  filterType,
  from,
  to,
}: {
  transactions: Transaction[];
  categories: Category[];
  accounts: Account[];
  cards: CreditCard[];
  filterType: TransactionFilterType;
  from: string;
  to: string;
}) {
  const hasActiveFilters = filterType !== "all" || Boolean(from) || Boolean(to);
  const categoryById = new Map(
    categories.map((category) => [category.id, category])
  );
  const accountById = new Map(accounts.map((account) => [account.id, account]));
  const cardById = new Map(cards.map((card) => [card.id, card]));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Todas as transações</CardTitle>
        <CardAction>
          <TransactionFilterButton
            type={filterType}
            from={from}
            to={to}
            active={hasActiveFilters}
          />
        </CardAction>
      </CardHeader>
      <CardContent>
        {transactions.length === 0 ? (
          <div className="flex min-h-44 items-center justify-center rounded-3xl border border-dashed border-border bg-muted/30 px-4 text-center text-sm text-muted-foreground">
            Nenhuma transação registrada.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {transactions.map((transaction) => {
              const isIncome = transaction.type === "income";
              const Icon = isIncome ? TrendingUp : TrendingDown;
              const category = transaction.category_id
                ? categoryById.get(transaction.category_id)
                : null;
              const source = transaction.account_id
                ? accountById.get(transaction.account_id)
                : transaction.credit_card_id
                  ? cardById.get(transaction.credit_card_id)
                  : null;

              return (
                <div
                  key={transaction.id}
                  className="flex items-center gap-4 py-4 first:pt-0 last:pb-0"
                >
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
                      <span>{category?.name ?? "Sem categoria"}</span>
                      {source ? (
                        <span className="inline-flex items-center gap-1">
                          <span
                            className="size-2 rounded-full"
                            style={{
                              backgroundColor:
                                source.color ?? "var(--muted-foreground)",
                            }}
                          />
                          {source.name}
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
                      key={transaction.updated_at}
                      menuLabel={`Ações de ${transaction.title}`}
                      editTitle="Editar transação"
                      editDescription="Atualize os dados financeiros deste lançamento."
                      editForm={
                        <EditTransactionForm
                          transaction={transaction}
                          categories={categories}
                          accounts={accounts}
                          cards={cards}
                        />
                      }
                      deleteTitle="Excluir transação?"
                      deleteDescription={`“${transaction.title}” será removida permanentemente.`}
                      deleteAction={deleteTransaction}
                      deleteId={transaction.id}
                    />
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
