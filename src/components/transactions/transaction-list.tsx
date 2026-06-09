import { TrendingDown, TrendingUp } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DeleteTransactionButton } from "@/components/transactions/delete-transaction-button";
import { EditTransactionDialog } from "@/components/transactions/edit-transaction-dialog";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/category";
import type { Transaction } from "@/types/transaction";

export function TransactionList({
  transactions,
  categories,
}: {
  transactions: Transaction[];
  categories: Category[];
}) {
  const categoryById = new Map(
    categories.map((category) => [category.id, category])
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Transações recentes</CardTitle>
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
                    <EditTransactionDialog
                      transaction={transaction}
                      categories={categories}
                    />
                    <DeleteTransactionButton
                      id={transaction.id}
                      title={transaction.title}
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
