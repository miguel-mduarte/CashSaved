import type { ForecastRisk } from "@/types/forecast";

// Estilos compartilhados pelas features do forecast (simulador, melhor mês, etc.).
export const riskBadgeClass: Record<ForecastRisk, string> = {
  healthy: "bg-success/10 text-success",
  attention: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
  risk: "bg-orange-500/10 text-orange-600",
  critical: "bg-destructive/10 text-destructive",
};

export const riskTextClass: Record<ForecastRisk, string> = {
  healthy: "text-success",
  attention: "text-yellow-600 dark:text-yellow-400",
  risk: "text-orange-500",
  critical: "text-destructive",
};
