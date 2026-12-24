import Decimal from "decimal.js";
import type {
  Asset,
  Holding,
  InvestmentTransaction,
  Portfolio,
} from "@/types/investment";

// 20 dígitos por operando. Margem para produtos, acúmulos e divisões de custo médio.
const D = Decimal.clone({ precision: 80 });
export type HoldingView = Holding & {
  portfolio_id: string;
  portfolio_name: string;
  symbol: string;
  name: string;
  type: Asset["type"];
};
export type InvestmentMetrics = {
  totalInvested: string;
  holdingsCount: number;
  totalIncome: string;
  netIncome: string;
  incomeFees: string;
  realized: string;
  holdings: HoldingView[];
};
export type InvestmentSnapshot = {
  transactions: InvestmentTransaction[];
  assets: Asset[];
  portfolios: Portfolio[];
};

// Snapshot UTC. Compare também os microssegundos, sem passar por Date.
const utc = (stamp: string) => stamp.replace(/(Z|[+]00:00)$/, "");
function compare(a: InvestmentTransaction, b: InvestmentTransaction) {
  const date = a.transaction_date.localeCompare(b.transaction_date);
  if (date) return date;
  if (a.position_order != null && b.position_order != null)
    return new D(a.position_order).cmp(b.position_order);
  if (a.position_order != null) return 1;
  if (b.position_order != null) return -1;
  return (
    utc(a.created_at).localeCompare(utc(b.created_at)) ||
    a.id.localeCompare(b.id)
  );
}

export function calculateInvestmentMetrics({
  transactions,
  assets,
  portfolios,
}: InvestmentSnapshot): InvestmentMetrics {
  const instruments = new Map(assets.map((a) => [a.id, a]));
  const accounts = new Map(portfolios.map((p) => [p.id, p]));
  const positions = new Map<
    string,
    {
      asset: Asset;
      portfolio: Portfolio;
      units: Decimal;
      cost: Decimal;
      gain: Decimal;
    }
  >();
  let gross = new D(0),
    charges = new D(0);
  for (const tx of [...transactions].sort(compare)) {
    const asset = instruments.get(tx.asset_id),
      portfolio = accounts.get(tx.portfolio_id);
    if (
      !asset ||
      !portfolio ||
      asset.currency !== "BRL" ||
      tx.currency !== "BRL"
    )
      throw new Error("Histórico incompleto ou moeda incompatível");
    const quantity = new D(tx.quantity),
      price = new D(tx.price),
      fees = new D(tx.fees);
    if (
      !price.isFinite() ||
      !price.gt(0) ||
      price.dp() > 8 ||
      !quantity.isFinite() ||
      quantity.dp() > 8 ||
      !fees.isFinite() ||
      fees.lt(0) ||
      fees.dp() > 2
    )
      throw new Error("Valores de investimento inválidos");
    if (tx.type === "dividend" || tx.type === "interest") {
      if (!quantity.isZero()) throw new Error("Provento com quantidade");
      gross = gross.plus(price);
      charges = charges.plus(fees);
      continue;
    }
    if ((tx.type !== "buy" && tx.type !== "sell") || !quantity.gt(0))
      throw new Error("Operação não suportada");
    const key = portfolio.id + ":" + asset.id;
    const position = positions.get(key) ?? {
      asset,
      portfolio,
      units: new D(0),
      cost: new D(0),
      gain: new D(0),
    };
    const amount = quantity.times(price);
    if (tx.type === "buy") {
      position.units = position.units.plus(quantity);
      position.cost = position.cost.plus(amount).plus(fees);
    } else {
      if (quantity.gt(position.units))
        throw new Error("Saldo histórico negativo");
      const remaining = position.units.minus(quantity);
      const nextCost = position.cost.times(remaining).div(position.units);
      const soldCost = position.cost.minus(nextCost);
      position.gain = position.gain.plus(amount.minus(fees).minus(soldCost));
      position.cost = nextCost;
      position.units = remaining;
    }
    positions.set(key, position);
  }
  let invested = new D(0),
    realized = new D(0);
  const holdings: HoldingView[] = [];
  for (const { portfolio, asset, units, cost, gain } of positions.values()) {
    realized = realized.plus(gain);
    if (units.isZero()) continue;
    invested = invested.plus(cost);
    holdings.push({
      portfolio_id: portfolio.id,
      portfolio_name: portfolio.name,
      asset_id: asset.id,
      symbol: asset.symbol,
      name: asset.name,
      type: asset.type,
      quantity: units.toFixed(),
      average_cost: cost.div(units).toFixed(),
      invested: cost.toFixed(),
      realized_pnl: gain.toFixed(),
    });
  }
  holdings.sort((a, b) => new D(b.invested).cmp(a.invested));
  return {
    holdings,
    holdingsCount: holdings.length,
    totalInvested: invested.toFixed(),
    realized: realized.toFixed(),
    totalIncome: gross.toFixed(),
    incomeFees: charges.toFixed(),
    netIncome: gross.minus(charges).toFixed(),
  };
}
