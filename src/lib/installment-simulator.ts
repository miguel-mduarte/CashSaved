import { riskFor } from "@/lib/forecast-engine";
import type { ForecastMonth, ForecastRisk } from "@/types/forecast";
import type {
  BetterStartMonth,
  InstallmentComparison,
  InstallmentScenario,
  SimulatedMonth,
} from "@/types/installment";

const riskRank: Record<ForecastRisk, number> = {
  healthy: 0,
  attention: 1,
  risk: 2,
  critical: 3,
};

function round2(value: number) {
  return Math.round(value * 100) / 100;
}

function worseRisk(a: ForecastRisk, b: ForecastRisk) {
  return riskRank[b] > riskRank[a] ? b : a;
}

// Avança N meses sobre uma chave "YYYY-MM" preservando o formato.
function addMonthsToKey(key: string, months: number) {
  const [year, month] = key.split("-").map(Number);
  const date = new Date(year, month - 1 + months, 1);

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}`;
}

// Distribui o valor total em N parcelas por mês a partir da data da compra.
// A última parcela absorve a diferença de arredondamento.
function installmentsByMonth(
  purchaseKey: string,
  totalAmount: number,
  installments: number
) {
  const base = round2(totalAmount / installments);
  const map = new Map<string, number>();

  for (let index = 0; index < installments; index += 1) {
    const key = addMonthsToKey(purchaseKey, index);
    const value =
      index === installments - 1
        ? round2(totalAmount - base * (installments - 1))
        : base;

    map.set(key, round2((map.get(key) ?? 0) + value));
  }

  return map;
}

type SimulateInput = {
  baseMonths: ForecastMonth[];
  startingBalance: number;
  totalAmount: number;
  installments: number;
  purchaseDate: string;
};

export function simulateInstallment({
  baseMonths,
  startingBalance,
  totalAmount,
  installments,
  purchaseDate,
}: SimulateInput): InstallmentScenario {
  const purchaseKey = purchaseDate.slice(0, 7);
  const byMonth = installmentsByMonth(purchaseKey, totalAmount, installments);
  const horizonKeys = new Set(baseMonths.map((month) => month.key));

  let running = startingBalance;
  let minCumulativeBalance = Number.POSITIVE_INFINITY;
  let maxCommitment: number | null = null;
  let worstRisk: ForecastRisk = "healthy";
  let monthsUsingAccumulatedBalance = 0;
  const affectedMonths: SimulatedMonth[] = [];

  const months = baseMonths.map((month) => {
    const installmentAmount = byMonth.get(month.key) ?? 0;
    const expenses = round2(month.expenses + installmentAmount);
    const projectedBalance = round2(month.income - expenses);
    const cumulativeBalance = round2(running + projectedBalance);
    const commitment = month.income > 0 ? expenses / month.income : null;
    const risk = riskFor({ commitment, cumulativeBalance });
    // A receita do mês cobre tudo? Caso contrário, o déficit sai da reserva.
    const coveredByIncome = projectedBalance >= 0;
    const usesAccumulatedBalance = !coveredByIncome && cumulativeBalance >= 0;

    running = cumulativeBalance;
    minCumulativeBalance = Math.min(minCumulativeBalance, cumulativeBalance);
    if (commitment !== null) {
      maxCommitment = Math.max(maxCommitment ?? 0, commitment);
    }
    worstRisk = worseRisk(worstRisk, risk);

    const simulated: SimulatedMonth = {
      ...month,
      expenses,
      projectedBalance,
      cumulativeBalance,
      commitment,
      risk,
      installmentAmount,
      baselineProjectedBalance: month.projectedBalance,
      baselineCumulativeBalance: month.cumulativeBalance,
      coveredByIncome,
      usesAccumulatedBalance,
    };

    if (installmentAmount > 0) {
      affectedMonths.push(simulated);
      if (!coveredByIncome) {
        monthsUsingAccumulatedBalance += 1;
      }
    }

    return simulated;
  });

  let installmentsBeyondHorizon = 0;
  for (let index = 0; index < installments; index += 1) {
    if (!horizonKeys.has(addMonthsToKey(purchaseKey, index))) {
      installmentsBeyondHorizon += 1;
    }
  }

  return {
    installments,
    installmentAmount: round2(totalAmount / installments),
    totalAmount,
    firstMonthKey: purchaseKey,
    lastMonthKey: addMonthsToKey(purchaseKey, installments - 1),
    months,
    affectedMonths,
    worstRisk,
    minCumulativeBalance:
      minCumulativeBalance === Number.POSITIVE_INFINITY
        ? startingBalance
        : minCumulativeBalance,
    maxCommitment,
    feasible: minCumulativeBalance >= 0,
    monthsUsingAccumulatedBalance,
    installmentsBeyondHorizon,
  };
}

function describeRecommendation(
  scenario: InstallmentScenario,
  kind: "infeasible" | "cash" | "healthy" | "attention" | "tight"
): string {
  const installmentLabel =
    scenario.installments === 1
      ? "à vista"
      : `${scenario.installments}x`;

  const reserveMonths = scenario.monthsUsingAccumulatedBalance;
  const reserveNote =
    reserveMonths > 0
      ? ` Em ${reserveMonths} ${
          reserveMonths === 1 ? "mês" : "meses"
        } a receita não cobre a parcela e você precisará usar o saldo acumulado.`
      : "";

  switch (kind) {
    case "infeasible":
      return "Mesmo no parcelamento mais longo seu saldo fica negativo em algum mês. Considere adiar a compra ou reduzir o valor.";
    case "cash":
      return `Você consegue pagar à vista sem comprometer seu saldo nos próximos meses.${reserveNote}`;
    case "healthy":
      return `Pague em ${installmentLabel}: é o prazo mais curto que mantém todos os meses saudáveis.${reserveNote}`;
    case "attention":
      return `Pague em ${installmentLabel}: é o prazo mais curto que mantém o saldo positivo, com alguns meses em atenção.${reserveNote}`;
    case "tight":
      return `${installmentLabel} mantém o saldo positivo, mas aperta o orçamento em alguns meses. Avalie com cuidado.${reserveNote}`;
  }
}

function fewestInstallments(scenarios: InstallmentScenario[]) {
  return scenarios.reduce((best, current) =>
    current.installments < best.installments ? current : best
  );
}

type CompareInput = {
  baseMonths: ForecastMonth[];
  startingBalance: number;
  totalAmount: number;
  purchaseDate: string;
  options: number[];
};

export function compareInstallmentScenarios({
  baseMonths,
  startingBalance,
  totalAmount,
  purchaseDate,
  options,
}: CompareInput): InstallmentComparison {
  const scenarios = options
    .slice()
    .sort((a, b) => a - b)
    .map((installments) =>
      simulateInstallment({
        baseMonths,
        startingBalance,
        totalAmount,
        installments,
        purchaseDate,
      })
    );

  const baselineWorstRisk = baseMonths.reduce<ForecastRisk>(
    (worst, month) => worseRisk(worst, month.risk),
    "healthy"
  );

  const feasible = scenarios.filter((scenario) => scenario.feasible);
  const healthyNow = feasible.filter(
    (scenario) => riskRank[scenario.worstRisk] <= riskRank.healthy
  );
  // Uma opção é "segura" se mantém o saldo positivo e não piora o risco além do
  // que a previsão já tem sem a compra (a linha de base raramente é 100% saudável).
  const hasSafeOption = scenarios.some((scenario) =>
    isSafeScenario(scenario, baselineWorstRisk)
  );

  let recommended: InstallmentScenario;
  let kind: Parameters<typeof describeRecommendation>[1];

  if (feasible.length === 0) {
    // Nenhum prazo evita saldo negativo: indicar o que menos prejudica.
    recommended = scenarios.reduce((best, current) =>
      current.minCumulativeBalance > best.minCumulativeBalance ? current : best
    );
    kind = "infeasible";
  } else {
    const acceptable = feasible.filter(
      (scenario) => riskRank[scenario.worstRisk] <= riskRank.attention
    );
    const pool = healthyNow.length
      ? healthyNow
      : acceptable.length
        ? acceptable
        : feasible;

    recommended = fewestInstallments(pool);

    if (healthyNow.length && recommended.installments === 1) {
      kind = "cash";
    } else if (healthyNow.length) {
      kind = "healthy";
    } else if (acceptable.length) {
      kind = "attention";
    } else {
      kind = "tight";
    }
  }

  // Se nenhuma opção começando na data escolhida é segura, procurar o mês mais
  // próximo à frente que tenha uma — vale para parcelado e à vista.
  const betterStartMonth = hasSafeOption
    ? null
    : findBetterStartMonth({
        baseMonths,
        startingBalance,
        totalAmount,
        options,
        afterKey: purchaseDate.slice(0, 7),
        baselineWorstRisk,
      });

  return {
    scenarios,
    recommended,
    reason: describeRecommendation(recommended, kind),
    baselineWorstRisk,
    hasSafeOption,
    betterStartMonth,
  };
}

// Mantém o saldo positivo e não agrava o risco além do que a previsão já tem.
function isSafeScenario(
  scenario: InstallmentScenario,
  baselineWorstRisk: ForecastRisk
) {
  return (
    scenario.feasible &&
    riskRank[scenario.worstRisk] <= riskRank[baselineWorstRisk]
  );
}

type FindBetterStartInput = {
  baseMonths: ForecastMonth[];
  startingBalance: number;
  totalAmount: number;
  options: number[];
  // Avaliar apenas meses estritamente após esta chave "YYYY-MM".
  afterKey: string;
  baselineWorstRisk: ForecastRisk;
};

// Caminha os meses do horizonte à frente da data escolhida e retorna o primeiro
// em que alguma opção (à vista ou parcelada) é segura (não piora a previsão).
function findBetterStartMonth({
  baseMonths,
  startingBalance,
  totalAmount,
  options,
  afterKey,
  baselineWorstRisk,
}: FindBetterStartInput): BetterStartMonth | null {
  for (let index = 0; index < baseMonths.length; index += 1) {
    const month = baseMonths[index];

    if (month.key <= afterKey) {
      continue;
    }

    const safe = options
      .map((installments) =>
        simulateInstallment({
          baseMonths,
          startingBalance,
          totalAmount,
          installments,
          purchaseDate: `${month.key}-01`,
        })
      )
      .filter((scenario) => isSafeScenario(scenario, baselineWorstRisk));

    if (safe.length) {
      return {
        monthKey: month.key,
        label: month.label,
        monthIndex: index,
        recommended: fewestInstallments(safe),
      };
    }
  }

  return null;
}
