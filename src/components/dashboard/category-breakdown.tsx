"use client";

import { useState } from "react";
import { BarChart2, PieChart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { CategoryBreakdownItem } from "@/lib/financial-metrics";

const RADIUS = 40;
const STROKE_WIDTH = 14;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const SEGMENT_GAP = 1.5;

export function CategoryBreakdown({ items }: { items: CategoryBreakdownItem[] }) {
  const [view, setView] = useState<"bars" | "donut">("bars");

  if (items.length === 0) {
    return (
      <div className="flex min-h-32 items-center justify-center rounded-3xl border border-dashed border-border bg-muted/30 px-4 text-center text-sm text-muted-foreground">
        Nenhuma despesa registrada neste mês.
      </div>
    );
  }

  const top5 = items.slice(0, 5);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end gap-1">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setView("bars")}
          title="Barras horizontais"
          className={cn(view === "bars" && "bg-muted text-foreground")}
        >
          <BarChart2 className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setView("donut")}
          title="Gráfico de rosca"
          className={cn(view === "donut" && "bg-muted text-foreground")}
        >
          <PieChart className="size-4" />
        </Button>
      </div>

      {view === "bars" ? (
        <BarsView items={top5} />
      ) : (
        <DonutView items={top5} />
      )}
    </div>
  );
}

function BarsView({ items }: { items: CategoryBreakdownItem[] }) {
  return (
    <div className="flex flex-col gap-4">
      {items.map((item) => (
        <div key={item.id} className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="truncate text-sm font-medium">{item.name}</span>
            </div>
            <div className="shrink-0 text-right">
              <div className="text-sm font-semibold">
                {formatCurrency(item.amount)}
              </div>
              <div className="text-xs text-muted-foreground">
                {item.percentage.toFixed(0)}%
              </div>
            </div>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.max(item.percentage, 3)}%`,
                backgroundColor: item.color,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function DonutView({ items }: { items: CategoryBreakdownItem[] }) {
  const total = items.reduce((sum, item) => sum + item.amount, 0);

  let cumulativeOffset = 0;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
      <div className="relative shrink-0">
        <svg
          width="160"
          height="160"
          viewBox="0 0 100 100"
          style={{ transform: "rotate(-90deg)" }}
        >
          {/* Background ring */}
          <circle
            cx="50"
            cy="50"
            r={RADIUS}
            fill="none"
            stroke="var(--muted)"
            strokeWidth={STROKE_WIDTH}
          />
          {items.map((item) => {
            const segmentLength =
              (item.percentage / 100) * CIRCUMFERENCE - SEGMENT_GAP;
            const dashArray = `${Math.max(segmentLength, 0)} ${CIRCUMFERENCE}`;
            const dashOffset = -cumulativeOffset;
            cumulativeOffset += segmentLength + SEGMENT_GAP;

            return (
              <circle
                key={item.id}
                cx="50"
                cy="50"
                r={RADIUS}
                fill="none"
                stroke={item.color}
                strokeWidth={STROKE_WIDTH}
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
                strokeLinecap="butt"
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] text-muted-foreground">Total</span>
          <span className="text-xs font-semibold tabular-nums">
            {formatCurrency(total)}
          </span>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between gap-3"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="truncate text-sm">{item.name}</span>
            </div>
            <div className="shrink-0 text-right">
              <div className="text-xs font-semibold tabular-nums">
                {formatCurrency(item.amount)}
              </div>
              <div className="text-xs text-muted-foreground">
                {item.percentage.toFixed(0)}%
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
