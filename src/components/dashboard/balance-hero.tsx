"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type BalanceHeroProps = {
  monthLabel: string;
  prevMonth: string;
  nextMonth: string;
  balance: string;
  income: string;
  expense: string;
  balanceChangeLabel: string;
  balancePositive: boolean;
};

const MASK = "R$ ••••••";
const STORAGE_KEY = "cs:hide-balance";

// "Ocultar saldo" é estado externo (localStorage). Lemos via
// useSyncExternalStore para refletir o storage sem disparar renders em cascata.
const hideListeners = new Set<() => void>();

function subscribeHidden(listener: () => void) {
  hideListeners.add(listener);
  return () => hideListeners.delete(listener);
}

function getHiddenSnapshot(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getHiddenServerSnapshot(): boolean {
  return false;
}

function setHiddenBalance(next: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
  } catch {
    // localStorage indisponível (modo privado): ignora a persistência.
  }
  hideListeners.forEach((listener) => listener());
}

// Hero de saldo no padrão de bancos digitais: um número em destaque, navegação
// de mês inline e toggle de olho para ocultar valores (persistido em localStorage).
export function BalanceHero({
  monthLabel,
  prevMonth,
  nextMonth,
  balance,
  income,
  expense,
  balanceChangeLabel,
  balancePositive,
}: BalanceHeroProps) {
  const hidden = useSyncExternalStore(
    subscribeHidden,
    getHiddenSnapshot,
    getHiddenServerSnapshot
  );

  const toggle = () => setHiddenBalance(!hidden);

  const show = (value: string) => (hidden ? MASK : value);

  return (
    <Card>
      <CardContent className="flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <Link
              href={`/dashboard?month=${prevMonth}`}
              aria-label="Ver mês anterior"
              className="inline-flex items-center justify-center rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-muted/50"
            >
              <ArrowLeft className="size-4" />
            </Link>
            <span className="min-w-32 text-center text-sm font-medium">
              {monthLabel}
            </span>
            <Link
              href={`/dashboard?month=${nextMonth}`}
              aria-label="Ver próximo mês"
              className="inline-flex items-center justify-center rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-muted/50"
            >
              <ArrowRight className="size-4" />
            </Link>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={toggle}
            aria-label={hidden ? "Mostrar valores" : "Ocultar valores"}
          >
            {hidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </Button>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">Saldo do mês</div>
            <div
              className={cn(
                "text-3xl font-semibold tabular-nums",
                !balancePositive && "text-destructive"
              )}
            >
              {show(balance)}
            </div>
            <div className="text-xs text-muted-foreground">
              {balanceChangeLabel}
            </div>
          </div>

          <div className="grid w-full grid-cols-2 gap-3 sm:w-auto">
            <div className="flex items-center gap-2 rounded-2xl border border-border px-3 py-2">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-success/10 text-success">
                <TrendingUp className="size-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-muted-foreground">Receitas</div>
                <div className="truncate text-sm font-semibold tabular-nums">
                  {show(income)}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-border px-3 py-2">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
                <TrendingDown className="size-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-muted-foreground">Despesas</div>
                <div className="truncate text-sm font-semibold tabular-nums">
                  {show(expense)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
