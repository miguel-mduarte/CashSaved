import type { ForecastMonth, ForecastRisk } from "@/types/forecast";

// Preços de parcelamento avaliados por padrão pelo simulador.
export const defaultInstallmentOptions = [1, 3, 6, 12] as const;

// Um mês do forecast recalculado considerando a parcela simulada.
export type SimulatedMonth = ForecastMonth & {
  // Valor da parcela que cai neste mês (0 quando não há parcela).
  installmentAmount: number;
  // Saldo do mês / acumulado da linha de base (sem a compra), para comparação.
  baselineProjectedBalance: number;
  baselineCumulativeBalance: number;
  // A receita do mês cobre as despesas + parcela (saldo do mês >= 0).
  coveredByIncome: boolean;
  // Saldo do mês é negativo, mas o saldo acumulado ainda absorve: usa reserva.
  usesAccumulatedBalance: boolean;
};

// Resultado de simular a compra em um número específico de parcelas.
export type InstallmentScenario = {
  installments: number;
  // Primeira parcela e cronograma integral em reais.
  amounts: number[];
  amountBeyondHorizon: number;
  installmentAmount: number;
  totalAmount: number;
  firstMonthKey: string;
  lastMonthKey: string;
  // Forecast completo recalculado (12 meses) com a parcela aplicada.
  months: SimulatedMonth[];
  // Apenas os meses que recebem uma parcela dentro do horizonte.
  affectedMonths: SimulatedMonth[];
  // Pior nível de risco em qualquer mês do horizonte com a compra aplicada.
  worstRisk: ForecastRisk;
  // Menor saldo acumulado no horizonte (define a viabilidade).
  minCumulativeBalance: number;
  // Maior comprometimento de renda no horizonte; null se nenhum mês tem receita.
  maxCommitment: number | null;
  // Prazo completo e saldo acumulado nunca negativo.
  feasible: boolean;
  // Meses com parcela em que a receita não cobre o mês e é preciso usar a reserva.
  monthsUsingAccumulatedBalance: number;
  // Parcelas que caem além dos 12 meses projetados (não simuladas).
  installmentsBeyondHorizon: number;
};

// Sugestão de adiar o início da compra quando a data escolhida não tem opção
// saudável: o mês mais próximo (à frente) em que existe uma, com a melhor opção.
export type BetterStartMonth = {
  monthKey: string;
  label: string;
  // Posição no horizonte (0 = mês atual).
  monthIndex: number;
  // Melhor opção (à vista ou parcelada) começando neste mês.
  recommended: InstallmentScenario;
};

export type InstallmentComparison = {
  scenarios: InstallmentScenario[];
  recommended: InstallmentScenario | null;
  reason: string;
  // Pior risco da linha de base (sem a compra), para contextualizar.
  baselineWorstRisk: ForecastRisk;
  // Existe ao menos uma opção segura (não piora a previsão) já na data escolhida?
  hasSafeOption: boolean;
  // Mês mais próximo à frente com uma opção segura; null se a data já tem uma
  // (ou se nenhum mês do horizonte tem).
  betterStartMonth: BetterStartMonth | null;
};
