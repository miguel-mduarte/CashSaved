"use client";
import { isCivilDate } from "@/lib/civil-date";
import { maxMoney } from "@/lib/money";

import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  PiggyBank,
  RotateCcw,
  ShoppingCart,
  Sparkles,
} from "lucide-react";
import { useMemo, useState } from "react";
import { riskBadgeClass, riskTextClass } from "@/components/forecast/risk-styles";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CurrencyInput } from "@/components/ui/currency-input";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { businessDay } from "@/lib/civil-date";
import { formatCurrency } from "@/lib/formatters";
import { compareInstallmentScenarios } from "@/lib/installment-simulator";
import { cn } from "@/lib/utils";
import type { ForecastMonth } from "@/types/forecast";
import { forecastRiskLabels } from "@/types/forecast";
import type { BetterStartMonth, InstallmentScenario } from "@/types/installment";

function installmentLabel(installments: number) {
  return installments === 1 ? "À vista" : `${installments}x`;
}

function scheduleLabel(scenario: InstallmentScenario) {
  const { amounts, installmentAmount } = scenario;
  const firstHigher = amounts.findIndex(value => value !== installmentAmount);
  if (firstHigher < 0) return amounts.length === 1 ? formatCurrency(installmentAmount)
    : `${amounts.length}× ${formatCurrency(installmentAmount)}`;
  return `${firstHigher}× ${formatCurrency(installmentAmount)} + ${amounts.length - firstHigher}× ${formatCurrency(amounts[firstHigher])}`;
}

function betterStartMonthMessage(better: BetterStartMonth) {
  const { recommended, label } = better;

  if (recommended.installments === 1) {
    return `Começando em ${label}, você consegue pagar à vista sem comprometer sua previsão.`;
  }

  return `Começando em ${label}, você consegue pagar em ${scheduleLabel(recommended)} sem comprometer sua previsão.`;
}

function ScenarioCard({
  scenario,
  isRecommended,
  isActive,
  onSelect,
}: {
  scenario: InstallmentScenario;
  isRecommended: boolean;
  isActive: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex flex-col gap-2 rounded-2xl border bg-card p-4 text-left transition-colors",
        isActive
          ? "border-primary ring-1 ring-primary"
          : "border-border hover:border-primary/40",
        !scenario.feasible && "opacity-80"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">
          {installmentLabel(scenario.installments)}
        </span>
        {isRecommended ? (
          <span className="inline-flex items-center gap-1 rounded-3xl bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
            <Sparkles className="size-3" />
            Recomendado
          </span>
        ) : null}
      </div>

      <div className="text-lg font-semibold tabular-nums">
        {scheduleLabel(scenario)}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span
          className={cn(
            "inline-flex items-center rounded-3xl px-2 py-0.5 font-medium",
            riskBadgeClass[scenario.worstRisk]
          )}
        >
          {scenario.installmentsBeyondHorizon ? "Análise parcial" : forecastRiskLabels[scenario.worstRisk]}
        </span>
        <span className="text-muted-foreground">
          Saldo mín.{" "}
          <span
            className={cn(
              "font-medium tabular-nums",
              scenario.minCumulativeBalance < 0
                ? "text-destructive"
                : "text-foreground"
            )}
          >
            {formatCurrency(scenario.minCumulativeBalance)}
          </span>
        </span>
      </div>

      {scenario.monthsUsingAccumulatedBalance > 0 ? (
        <div className="flex items-center gap-1 text-xs text-yellow-700 dark:text-yellow-400">
          <PiggyBank className="size-3" />
          Usa reserva em {scenario.monthsUsingAccumulatedBalance}{" "}
          {scenario.monthsUsingAccumulatedBalance > 1 ? "meses" : "mês"}
        </div>
      ) : null}

      {scenario.installmentsBeyondHorizon > 0 ? (
        <div className="text-xs text-muted-foreground">
          {scenario.installmentsBeyondHorizon} parcela
          {scenario.installmentsBeyondHorizon > 1 ? "s" : ""} fora da previsão, totalizando {formatCurrency(scenario.amountBeyondHorizon)}.
        </div>
      ) : null}
    </button>
  );
}

function ScenarioImpact({
  scenario,
  productName,
}: {
  scenario: InstallmentScenario;
  productName: string;
}) {
  const rows = scenario.affectedMonths;

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
        As parcelas desta compra caem além dos próximos 12 meses projetados.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="text-sm font-medium">
        Impacto de {productName ? `"${productName}" ` : ""}
        em {installmentLabel(scenario.installments).toLowerCase()}
      </div>
      <div className="space-y-2">
        {rows.map((month) => (
          <div
            key={month.key}
            className="rounded-2xl bg-muted/30 px-3 py-2.5 text-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium capitalize">{month.label}</span>
              {month.cumulativeBalance < 0 ? (
                <span className="inline-flex items-center gap-1 rounded-3xl bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                  <ShoppingCart className="size-3" />
                  Saldo negativo
                </span>
              ) : month.usesAccumulatedBalance ? (
                <span className="inline-flex items-center gap-1 rounded-3xl bg-yellow-500/10 px-2 py-0.5 text-xs font-medium text-yellow-700 dark:text-yellow-400">
                  <PiggyBank className="size-3" />
                  Usa saldo acumulado
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-3xl bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
                  <CheckCircle2 className="size-3" />
                  Coberto pela receita
                </span>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
              <span>
                Receita{" "}
                <span className="font-medium text-foreground">
                  {formatCurrency(month.income)}
                </span>
              </span>
              <span>
                Parcela{" "}
                <span className="font-medium text-destructive">
                  {formatCurrency(month.installmentAmount)}
                </span>
              </span>
              <span>
                Saldo do mês{" "}
                <span
                  className={cn(
                    "font-medium",
                    month.projectedBalance < 0
                      ? "text-destructive"
                      : "text-foreground"
                  )}
                >
                  {formatCurrency(month.projectedBalance)}
                </span>
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2 text-xs tabular-nums text-muted-foreground">
              <span>Acumulado</span>
              <span>{formatCurrency(month.baselineCumulativeBalance)}</span>
              <ArrowRight className="size-3" />
              <span className={cn("font-semibold", riskTextClass[month.risk])}>
                {formatCurrency(month.cumulativeBalance)}
              </span>
            </div>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Quando a receita do mês não cobre a parcela, a diferença sai do seu
        saldo acumulado (reserva).
      </p>
    </div>
  );
}

export function InstallmentSimulator({
  months,
  startingBalance,
  embedded = false,
}: {
  months: ForecastMonth[];
  startingBalance: number;
  embedded?: boolean;
}) {
  const today = months[0]?.asOf ?? businessDay();
  const [resetKey, setResetKey] = useState(0);
  const [productName, setProductName] = useState("");
  const [amount, setAmount] = useState(0);
  const [purchaseDate, setPurchaseDate] = useState(today);
  const [customInstallments, setCustomInstallments] = useState("");
  const [selectedInstallments, setSelectedInstallments] = useState<
    number | null
  >(null);

  function handleReset() {
    setProductName("");
    setAmount(0);
    setPurchaseDate(today);
    setCustomInstallments("");
    setSelectedInstallments(null);
    setResetKey((k) => k + 1);
  }

  const customCount = Number(customInstallments);
  const invalidTerm = customInstallments !== "" && (
    !Number.isInteger(customCount) || customCount < 2 ||
    customCount > Math.min(48, Math.round(amount * 100))
  );

  const options = useMemo(() => {
    const base = [1, 3, 6, 12];
    if (!invalidTerm && customCount >= 2 && !base.includes(customCount)) {
      base.push(customCount);
    }

    return base.sort((a, b) => a - b);
  }, [customCount, invalidTerm]);

  const comparison = useMemo(() => {
    if (amount <= 0 || amount > maxMoney || !isCivilDate(purchaseDate) || purchaseDate < today) {
      return null;
    }

    return compareInstallmentScenarios({
      baseMonths: months,
      startingBalance,
      totalAmount: amount,
      purchaseDate,
      options,
    });
  }, [amount, purchaseDate, months, startingBalance, options, today]);

  const activeScenario = comparison
    ? (comparison.scenarios.find(
        (scenario) => scenario.installments === selectedInstallments
      ) ?? comparison.recommended ?? comparison.scenarios[0])
    : null;

  const betterStart = comparison?.betterStartMonth ?? null;

  const description = (
    <p className="text-sm text-muted-foreground">
      Estimativa pelo caixa conjunto das contas. Cada parcela vence no dia da
      compra ou no último dia de meses mais curtos. Saídas futuras vêm antes de
      créditos do mesmo dia. Confira o vencimento real da fatura.
    </p>
  );

  const body = (
    <div className="grid gap-6 xl:grid-cols-[minmax(280px,360px)_1fr]">
          <FieldGroup className="gap-5">
            <Field>
              <FieldLabel htmlFor="installment-product">Produto</FieldLabel>
              <Input
                id="installment-product"
                value={productName}
                onChange={(event) => setProductName(event.target.value)}
                placeholder="Ex: Notebook, geladeira, viagem"
              />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="installment-amount">
                  Valor total
                </FieldLabel>
                <CurrencyInput
                  key={resetKey}
                  id="installment-amount"
                  onValueChange={setAmount}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="installment-date">
                  Data da compra
                </FieldLabel>
                <DatePicker
                  key={`${purchaseDate}-${resetKey}`}
                  id="installment-date"
                  defaultValue={purchaseDate}
                  onChange={setPurchaseDate}
                />
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="installment-custom">
                Comparar também (parcelas)
              </FieldLabel>
              <Input
                aria-invalid={invalidTerm}
                aria-describedby="installment-help"
                id="installment-custom"
                type="number"
                min="2"
                max="48"
                step="1"
                value={customInstallments}
                onChange={(event) => setCustomInstallments(event.target.value)}
                placeholder="Ex: 10"
              />
              <p id="installment-help" className="text-xs text-muted-foreground">
                Comparamos à vista, 3x, 6x e 12x quando cada parcela vale ao menos R$ 0,01.
                {invalidTerm && " Prazo indisponível para este valor."}
              </p>
            </Field>

            {purchaseDate < today && <p role="alert">Escolha hoje ou uma data futura.</p>}
            {comparison ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleReset}
                className="w-full"
              >
                <RotateCcw className="size-4" />
                Limpar simulação
              </Button>
            ) : null}
          </FieldGroup>

          <div className="flex flex-col gap-4">
            {comparison ? (
              <>
                <div
                  className={cn(
                    "flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm",
                    comparison.recommended?.feasible
                      ? "border-success/30 bg-success/10 text-success"
                      : "border-destructive/30 bg-destructive/10 text-destructive"
                  )}
                >
                  {comparison.recommended?.feasible ? (
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                  ) : (
                    <Sparkles className="mt-0.5 size-4 shrink-0" />
                  )}
                  <span>{comparison.reason}</span>
                </div>

                {!comparison.hasSafeOption && betterStart ? (
                  <div className="flex flex-col gap-2 rounded-2xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                    <span className="flex items-start gap-2 text-foreground">
                      <CalendarClock className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>{betterStartMonthMessage(betterStart)}</span>
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="shrink-0"
                      onClick={() =>
                        setPurchaseDate(`${betterStart.monthKey}-01`)
                      }
                    >
                      Usar esse mês
                    </Button>
                  </div>
                ) : null}

                <div className="grid gap-3 sm:grid-cols-2">
                  {comparison.scenarios.map((scenario) => (
                    <ScenarioCard
                      key={scenario.installments}
                      scenario={scenario}
                      isRecommended={
                        scenario.installments ===
                        comparison.recommended?.installments
                      }
                      isActive={
                        scenario.installments === activeScenario?.installments
                      }
                      onSelect={() =>
                        setSelectedInstallments(scenario.installments)
                      }
                    />
                  ))}
                </div>

                {activeScenario ? (
                  <ScenarioImpact
                    scenario={activeScenario}
                    productName={productName.trim()}
                  />
                ) : null}
              </>
            ) : (
              <div className="flex h-full min-h-40 items-center justify-center rounded-2xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                Informe o valor e a data da compra para simular o impacto nos
                próximos meses.
              </div>
            )}
          </div>
    </div>
  );

  if (embedded) {
    return (
      <div className="space-y-4">
        {description}
        {body}
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShoppingCart className="size-5" />
          Simulador de parcelamento
        </CardTitle>
        {description}
      </CardHeader>
      <CardContent>{body}</CardContent>
    </Card>
  );
}
