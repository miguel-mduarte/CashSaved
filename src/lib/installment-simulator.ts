import { isCivilDate } from "@/lib/civil-date";
import { cents, positiveMoney, reais, sumMoney } from "@/lib/money";
import { moneyRisk } from "@/lib/forecast-engine";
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

function validTerm(total: number, count: number) {
  return Number.isInteger(count) && count >= 1 && count <= Math.min(48, total);
}

export function distributeInstallments(totalAmount: number, count: number) {
  if (
    positiveMoney(totalAmount) === null ||
    !validTerm(cents(totalAmount), count)
  ) {
    throw new RangeError(
      "Cada parcela deve ter ao menos um centavo e o prazo máximo é 48 meses."
    );
  }
  const total = cents(totalAmount);
  const base = Math.floor(total / count);
  const firstHigher = count - (total % count);
  return Array.from({ length: count }, (_, i) =>
    reais(base + Number(i >= firstHigher))
  );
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
  if (!isCivilDate(purchaseDate))
    throw new RangeError("Data de compra inválida.");
  const purchaseKey = purchaseDate.slice(0, 7);
  const amounts = distributeInstallments(totalAmount, installments);
  const byMonth = new Map(
    amounts.map((value, index) => [addMonthsToKey(purchaseKey, index), value])
  );
  const horizonKeys = new Set(baseMonths.map((month) => month.key));

  let running = startingBalance;
  let minCumulativeBalance = Number.POSITIVE_INFINITY;
  let maxCommitment: number | null = null;
  let worstRisk: ForecastRisk = "healthy";
  let monthsUsingAccumulatedBalance = 0;
  const affectedMonths: SimulatedMonth[] = [];

  const months = baseMonths.map((month) => {
    const installmentAmount = byMonth.get(month.key) ?? 0;
    const expenses = sumMoney([month.expenses, installmentAmount]);
    const projectedBalance = sumMoney([month.income, -expenses]);
    const cumulativeBalance = sumMoney([running, projectedBalance]);
    const commitment = month.income > 0 ? expenses / month.income : null;
    let risk = moneyRisk(month.income, expenses, cumulativeBalance);
    // A receita do mês cobre tudo? Caso contrário, o déficit sai da reserva.
    const coveredByIncome = projectedBalance >= 0;
    const usesAccumulatedBalance = !coveredByIncome && cumulativeBalance >= 0;

    // O saldo realizado de hoje já inclui os lançamentos registrados.
    // Nos dias futuros, debite antes de contar créditos de horário desconhecido.
    if (month.cashDays && month.asOf) {
      const day = Math.min(
        Number(purchaseDate.slice(-2)),
        new Date(
          Number(month.key.slice(0, 4)),
          Number(month.key.slice(5)),
          0
        ).getDate()
      );
      const due = month.key + "-" + String(day).padStart(2, "0");
      let available = running;
      const dates = new Set(month.cashDays.map((d) => d.date));
      if (installmentAmount) dates.add(due);
      for (const date of [...dates].sort()) {
        const flow = month.cashDays.find((d) => d.date === date);
        const debit = date === due ? installmentAmount : 0;
        const earned = flow?.income ?? 0;
        const spent = flow?.expenses ?? 0;
        const confirmed =
          date <= month.asOf
            ? sumMoney([
                earned,
                -sumMoney(
                  month.plannedItems
                    .filter(
                      (i) => i.expectedDate === date && i.type === "income"
                    )
                    .map((i) => i.amount)
                ),
              ])
            : 0;
        available = sumMoney([available, confirmed, -spent, -debit]);
        if (date >= month.asOf) {
          minCumulativeBalance = Math.min(minCumulativeBalance, available);
          if (available < 0) risk = "critical";
        }
        available = sumMoney([available, earned, -confirmed]);
      }
    }
    const monthStart = running;
    running = cumulativeBalance;
    minCumulativeBalance = Math.min(minCumulativeBalance, cumulativeBalance);
    if (commitment !== null) {
      maxCommitment = Math.max(maxCommitment ?? 0, commitment);
    }
    worstRisk = worseRisk(worstRisk, risk);

    const simulated: SimulatedMonth = {
      ...month,
      startingBalance: monthStart,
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

  const outside = amounts.filter(
    (_, i) => !horizonKeys.has(addMonthsToKey(purchaseKey, i))
  );

  return {
    installments,
    installmentAmount: amounts[0],
    amounts,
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
    feasible:
      (!baseMonths[0]?.asOf || purchaseDate >= baseMonths[0].asOf) &&
      outside.length === 0 &&
      minCumulativeBalance >= 0,
    monthsUsingAccumulatedBalance,
    installmentsBeyondHorizon: outside.length,
    amountBeyondHorizon: sumMoney(outside),
  };
}

function describeRecommendation(
  scenario: InstallmentScenario,
  kind: "cash" | "healthy" | "attention" | "tight"
): string {
  const installmentLabel =
    scenario.installments === 1 ? "à vista" : `${scenario.installments}x`;

  const reserveMonths = scenario.monthsUsingAccumulatedBalance;
  const reserveNote =
    reserveMonths > 0
      ? ` Em ${reserveMonths} ${
          reserveMonths === 1 ? "mês" : "meses"
        } a receita não cobre a parcela e você precisará usar o saldo acumulado.`
      : "";

  switch (kind) {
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
  const validOptions = options.filter((n) => validTerm(cents(totalAmount), n));
  const scenarios = validOptions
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

  const complete = scenarios.filter((s) => s.installmentsBeyondHorizon === 0);
  let recommended: InstallmentScenario | null;
  let kind: Parameters<typeof describeRecommendation>[1] = "tight";

  if (feasible.length === 0) {
    recommended = null;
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
        options: validOptions,
        afterKey: purchaseDate.slice(0, 7),
        baselineWorstRisk,
      });

  return {
    scenarios,
    recommended,
    reason: recommended
      ? describeRecommendation(recommended, kind)
      : complete.length
        ? "Nos prazos avaliados por inteiro, falta saldo em pelo menos uma data. Considere adiar a compra ou reduzir o valor."
        : "Sem prazo válido inteiramente dentro da previsão. Não há recomendação.",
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
