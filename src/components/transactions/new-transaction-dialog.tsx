"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { TransactionForm } from "./transaction-form";
import type { Account, CreditCard } from "@/types/account";
import type { Category } from "@/types/category";

type NewTransactionDialogProps = {
  categories: Category[];
  accounts: Account[];
  cards: CreditCard[];
  trigger?: React.ReactNode;
};

// Dialog controlado: ao submeter, fecha imediatamente enquanto a Server Action
// roda em background (Optimistic UI — sem freeze do dialog).
export function NewTransactionDialog({
  categories,
  accounts,
  cards,
  trigger,
}: NewTransactionDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            <Plus className="size-4" />
            Nova transação
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova transação</DialogTitle>
          <DialogDescription>
            Registre uma receita ou despesa do seu fluxo financeiro.
          </DialogDescription>
        </DialogHeader>
        <TransactionForm
          embedded
          categories={categories}
          accounts={accounts}
          cards={cards}
          onSuccess={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
