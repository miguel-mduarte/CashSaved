"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ForecastMonth } from "@/types/forecast";

const COLLAPSED_COUNT = 3;

const riskBarColor: Record<ForecastMonth["risk"], string> = {
  healthy: "bg-success",
  attention: "bg-yellow-500",
  risk: "bg-orange-500",
  critical: "bg-destructive",
};

const riskTextColor: Record<ForecastMonth["risk"], string> = {
  healthy: "text-success",
  attention: "text-yellow-600 dark:text-yellow-400",
  risk: "text-orange-500",
  critical: "text-destructive",
};

export function ForecastTimeline({ months }: { months: ForecastMonth[] }) {
  const [expanded, setExpanded] = useState(false);
  const maxAbsolute = Math.max(
    ...months.map((m) => Math.abs(m.projectedBalance)),
    1
  );

  const visibleMonths = expanded ? months : months.slice(0, COLLAPSED_COUNT);
  const hiddenCount = months.length - COLLAPSED_COUNT;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Timeline financeira</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {visibleMonths.map((month) => {
            const barWidth = Math.min(
              100,
              (Math.abs(month.projectedBalance) / maxAbsolute) * 100
            );
            const isNegative = month.projectedBalance < 0;

            return (
              <div key={month.key} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="truncate capitalize text-muted-foreground">
                    {month.label}
                  </span>
                  <span
                    className={cn(
                      "shrink-0 font-semibold tabular-nums",
                      riskTextColor[month.risk]
                    )}
                  >
                    {formatCurrency(month.projectedBalance)}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted/50">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      isNegative ? "bg-destructive" : riskBarColor[month.risk]
                    )}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
        {hiddenCount > 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="mt-3 w-full"
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? "Ver menos" : `Ver mais ${hiddenCount} meses`}
            <ChevronDown
              className={cn(
                "size-4 transition-transform",
                expanded && "rotate-180"
              )}
            />
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
