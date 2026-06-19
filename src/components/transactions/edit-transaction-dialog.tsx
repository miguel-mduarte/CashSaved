"use client";

import { Pencil } from "lucide-react";
import { updateTransaction } from "@/actions/transactions";
import { TransactionCategorySelect } from "@/components/transactions/transaction-category-select";
import { TransactionSourceSelect } from "@/components/transactions/transaction-source-select";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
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
import { Textarea } from "@/components/ui/textarea";
import type { Account, CreditCard } from "@/types/account";
import type { Category } from "@/types/category";
import {
  encodeTransactionSource,
  type Transaction,
} from "@/types/transaction";

type EditTransactionDialogProps = {
  transaction: Transaction;
  categories: Category[];
  accounts: Account[];
  cards: CreditCard[];
};

export function EditTransactionDialog({
  transaction,
  categories,
  accounts,
  cards,
}: EditTransactionDialogProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          title="Editar transação"
          aria-label={`Editar ${transaction.title}`}
        >
          <Pencil className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar transação</DialogTitle>
          <DialogDescription>
            Atualize os dados financeiros deste lançamento.
          </DialogDescription>
        </DialogHeader>
        <form action={updateTransaction}>
          <input type="hidden" name="id" value={transaction.id} />
          <input type="hidden" name="type" value={transaction.type} />
          <FieldGroup className="gap-5">
            <Field>
              <FieldLabel htmlFor={`title-${transaction.id}`}>
                Título
              </FieldLabel>
              <Input
                id={`title-${transaction.id}`}
                name="title"
                defaultValue={transaction.title}
                required
              />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor={`amount-${transaction.id}`}>
                  Valor
                </FieldLabel>
                <Input
                  id={`amount-${transaction.id}`}
                  name="amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  inputMode="decimal"
                  defaultValue={Number(transaction.amount)}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor={`date-${transaction.id}`}>
                  Data
                </FieldLabel>
                <DatePicker
                  id={`date-${transaction.id}`}
                  name="transaction_date"
                  defaultValue={transaction.transaction_date}
                />
              </Field>
            </div>

            <Field>
              <FieldLabel>Categoria</FieldLabel>
              <TransactionCategorySelect
                categories={categories.filter(
                  (category) => category.type === transaction.type
                )}
                defaultValue={transaction.category_id}
              />
            </Field>

            <Field>
              <FieldLabel>Conta ou cartão</FieldLabel>
              <TransactionSourceSelect
                accounts={accounts}
                cards={cards}
                defaultValue={encodeTransactionSource(transaction)}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor={`description-${transaction.id}`}>
                Descrição
              </FieldLabel>
              <Textarea
                id={`description-${transaction.id}`}
                name="description"
                rows={3}
                defaultValue={transaction.description ?? ""}
              />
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
