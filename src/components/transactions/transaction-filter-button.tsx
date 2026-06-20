"use client";

import { Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { TransactionFilters } from "./transaction-filters";
import type { TransactionFilterType } from "@/types/transaction";

type TransactionFilterButtonProps = {
  type: TransactionFilterType;
  from: string;
  to: string;
  active: boolean;
};

// Filtro como ícone no canto do card da lista (padrão de apps de banco). Abre
// um Popover com o formulário; o submit (GET) navega e fecha o popover.
export function TransactionFilterButton({
  type,
  from,
  to,
  active,
}: TransactionFilterButtonProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="relative"
          aria-label="Filtrar transações"
        >
          <Filter className="size-4" />
          {active ? (
            <span className="absolute right-1 top-1 size-2 rounded-full bg-primary ring-2 ring-card" />
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        <TransactionFilters type={type} from={from} to={to} />
      </PopoverContent>
    </Popover>
  );
}
