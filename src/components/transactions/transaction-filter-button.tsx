"use client";

import Link from "next/link";
import { Filter, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { TransactionFilters } from "./transaction-filters";
import type { Category } from "@/types/category";
import type { TransactionFilterType } from "@/types/transaction";

type TransactionFilterButtonProps = {
  type: TransactionFilterType;
  from: string;
  to: string;
  category: string;
  categories: Category[];
  active: boolean;
};

export function TransactionFilterButton({
  type,
  from,
  to,
  category,
  categories,
  active,
}: TransactionFilterButtonProps) {
  return (
    <Sheet>
      <div className="flex items-center gap-1">
        {active ? (
          <Button
            asChild
            variant="ghost"
            size="icon-sm"
            aria-label="Limpar filtros"
          >
            <Link href="/dashboard/transactions" replace>
              <X className="size-4" />
            </Link>
          </Button>
        ) : null}
        <SheetTrigger asChild>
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
        </SheetTrigger>
      </div>
      <SheetContent side="right">
        <SheetHeader>
          <SheetTitle>Filtrar transações</SheetTitle>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-6 pb-6">
          <TransactionFilters
            type={type}
            from={from}
            to={to}
            category={category}
            categories={categories}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}
