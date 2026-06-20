"use client";

import { AlertTriangle, Info, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ForecastMonth } from "@/types/forecast";

type InsightType = "danger" | "warning" | "info" | "positive";

type Insight = {
  type: InsightType;
  message: string;
};

const insightConfig: Record<
  InsightType,
  { container: string; Icon: typeof AlertTriangle }
> = {
  danger: {
    container:
      "border-destructive/30 bg-destructive/10 text-destructive",
    Icon: AlertTriangle,
  },
  warning: {
    container:
      "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
    Icon: AlertTriangle,
  },
  info: {
    container: "border-border bg-muted/50 text-muted-foreground",
    Icon: Info,
  },
  positive: {
    container: "border-success/30 bg-success/10 text-success",
    Icon: TrendingUp,
  },
};

function generateInsights(months: ForecastMonth[]): Insight[] {
  const insights: Insight[] = [];

  // Meses críticos
  const criticalMonths = months.filter((m) => m.risk === "critical");
  if (criticalMonths.length > 0) {
    const labels = criticalMonths.map((m) => m.label).join(", ");
    insights.push({
      type: "danger",
      message: `${labels} ${criticalMonths.length === 1 ? "é um mês crítico" : "são meses críticos"} — risco de saldo negativo.`,
    });
  }

  // Primeiro mês com saldo acumulado negativo (se não for crítico já)
  const firstNegativeCumulative = months.find((m) => m.cumulativeBalance < 0);
  if (
    firstNegativeCumulative &&
    !criticalMonths.some((m) => m.key === firstNegativeCumulative.key)
  ) {
    insights.push({
      type: "danger",
      message: `Seu saldo acumulado ficará negativo em ${firstNegativeCumulative.label}.`,
    });
  }

  // Comprometimento crescente
  const withCommitment = months.filter((m) => m.commitment !== null);
  if (withCommitment.length >= 3) {
    const first = withCommitment[0].commitment!;
    const third = withCommitment[2].commitment!;
    if (third > first + 0.15 && third >= 0.6) {
      insights.push({
        type: "warning",
        message: `Seu comprometimento de renda está crescendo. Em ${withCommitment[2].label} chegará a ${Math.round(third * 100)}%.`,
      });
    }
  }

  // Meses de atenção (quando não há críticos)
  if (criticalMonths.length === 0) {
    const attentionMonths = months.filter(
      (m) => m.risk === "risk" || m.risk === "attention"
    );
    if (attentionMonths.length > 0) {
      const m = attentionMonths[0];
      insights.push({
        type: "warning",
        message: `${m.label} terá ${Math.round((m.commitment ?? 0) * 100)}% da renda comprometida — fique atento.`,
      });
    }
  }

  // Melhor mês nos próximos 6 meses
  const next6 = months.slice(0, 6).filter((m) => m.projectedBalance > 0);
  if (next6.length > 0) {
    const best = next6.reduce((a, b) =>
      a.projectedBalance > b.projectedBalance ? a : b
    );
    insights.push({
      type: "positive",
      message: `${best.label} é o mês com maior margem financeira nos próximos 6 meses.`,
    });
  }

  // Compromissos terminando este mês
  const currentItems = months[0]?.plannedItems ?? [];
  const nextItems = months[1]?.plannedItems ?? [];
  const ending = currentItems.filter(
    (item) =>
      item.recurrence === "monthly" &&
      !nextItems.some((ni) => ni.sourceId === item.sourceId)
  );
  if (ending.length > 0) {
    const titles = ending.map((i) => i.title).join(", ");
    insights.push({
      type: "info",
      message: `${ending.length === 1 ? "1 compromisso termina" : `${ending.length} compromissos terminam`} este mês: ${titles}.`,
    });
  }

  // Margem livre caindo abaixo de 20%
  const lowMargin = months
    .slice(1, 6)
    .find(
      (m) =>
        m.commitment !== null &&
        m.commitment >= 0.8 &&
        m.risk !== "critical" &&
        !criticalMonths.some((c) => c.key === m.key)
    );
  if (lowMargin && insights.every((i) => i.type !== "warning")) {
    insights.push({
      type: "warning",
      message: `Sua margem livre cairá abaixo de 20% em ${lowMargin.label}.`,
    });
  }

  return insights;
}

export function ForecastInsights({ months }: { months: ForecastMonth[] }) {
  const insights = generateInsights(months);

  if (insights.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      {insights.map((insight, index) => {
        const { container, Icon } = insightConfig[insight.type];
        return (
          <div
            key={index}
            className={cn(
              "flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm",
              container
            )}
          >
            <Icon className="mt-0.5 size-4 shrink-0" />
            <span>{insight.message}</span>
          </div>
        );
      })}
    </div>
  );
}
