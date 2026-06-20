"use client";

import Link from "next/link";
import {
  Plus,
  Upload,
  CalendarClock,
  TrendingUp,
  PiggyBank,
  Tags,
  type LucideIcon,
} from "lucide-react";
import { NewTransactionDialog } from "@/components/transactions/new-transaction-dialog";
import type { Account, CreditCard } from "@/types/account";
import type { Category } from "@/types/category";

type QuickAction = {
  label: string;
  href: string;
  icon: LucideIcon;
};

// Atalhos secundários (o primeiro, "Lançar", abre o form de nova transação).
const linkActions: QuickAction[] = [
  { label: "Importar", href: "/dashboard/import", icon: Upload },
  { label: "Previsão", href: "/dashboard/forecast", icon: CalendarClock },
  { label: "Investir", href: "/dashboard/investments", icon: TrendingUp },
  { label: "Contas", href: "/dashboard/accounts", icon: PiggyBank },
  { label: "Categorias", href: "/dashboard/categories", icon: Tags },
];

const chipClass =
  "group flex w-[4.5rem] shrink-0 flex-col items-center gap-1.5 text-center";
const iconWrapClass =
  "flex size-12 items-center justify-center rounded-2xl bg-muted/50 text-primary transition-colors group-hover:bg-accent";
const labelClass = "text-[11px] font-medium text-muted-foreground";

type QuickActionsProps = {
  categories: Category[];
  accounts: Account[];
  cards: CreditCard[];
};

// Atalhos em barra horizontal rolável, no padrão de bancos digitais.
export function QuickActions({ categories, accounts, cards }: QuickActionsProps) {
  return (
    <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <NewTransactionDialog
        categories={categories}
        accounts={accounts}
        cards={cards}
        trigger={
          <button type="button" className={chipClass}>
            <span className={iconWrapClass}>
              <Plus className="size-5" />
            </span>
            <span className={labelClass}>Lançar</span>
          </button>
        }
      />

      {linkActions.map((action) => {
        const Icon = action.icon;

        return (
          <Link key={action.href} href={action.href} className={chipClass}>
            <span className={iconWrapClass}>
              <Icon className="size-5" />
            </span>
            <span className={labelClass}>{action.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
