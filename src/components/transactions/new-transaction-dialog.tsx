"use client";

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
  // Permite customizar o gatilho (ex.: chip de atalho na Home). Padrão: botão.
  trigger?: React.ReactNode;
};

// Lançar transação vira uma ação on-demand (Dialog), liberando a tela para a
// lista. O `createTransaction` redireciona ao concluir, fechando o diálogo.
export function NewTransactionDialog({
  categories,
  accounts,
  cards,
  trigger,
}: NewTransactionDialogProps) {
  return (
    <Dialog>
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
        />
      </DialogContent>
    </Dialog>
  );
}
