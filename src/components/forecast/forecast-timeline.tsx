"use client";

import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/formatters";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ForecastMonth } from "@/types/forecast";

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
  const maxAbsolute = Math.max(
    ...months.map((m) => Math.abs(m.projectedBalance)),
    1
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Timeline financeira</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2.5">
          {months.map((month) => {
            const barWidth = Math.min(
              100,
              (Math.abs(month.projectedBalance) / maxAbsolute) * 100
            );
            const isNegative = month.projectedBalance < 0;

            return (
              <div key={month.key} className="flex items-center gap-3 text-sm">
                <div className="w-24 shrink-0 capitalize text-muted-foreground">
                  {month.label}
                </div>
                <div className="relative h-6 flex-1 overflow-hidden rounded-lg bg-muted/50">
                  <div
                    className={cn(
                      "h-full rounded-lg transition-all",
                      isNegative
                        ? "bg-destructive"
                        : riskBarColor[month.risk]
                    )}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
                <div
                  className={cn(
                    "w-28 shrink-0 text-right font-semibold tabular-nums",
                    riskTextColor[month.risk]
                  )}
                >
                  {formatCurrency(month.projectedBalance)}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
