import type {
  Asset,
  Holding,
  InvestmentTransaction,
  Portfolio,
} from "@/types/investment";

export type HoldingView = Holding & {
  portfolio_id: string;
  portfolio_name: string;
  symbol: string;
  name: string;
  type: Asset["type"];
};

export type InvestmentMetrics = {
  totalInvested: number;
  holdingsCount: number;
  totalIncome: number;
  holdings: HoldingView[];
};

export function calculateInvestmentMetrics({
  transactions,
  assets,
  portfolios,
}: {
  transactions: InvestmentTransaction[];
  assets: Asset[];
  portfolios: Portfolio[];
}): InvestmentMetrics {
  const assetById = new Map(assets.map((asset) => [asset.id, asset]));
  const portfolioById = new Map(
    portfolios.map((portfolio) => [portfolio.id, portfolio])
  );
  const positions = new Map<string, HoldingView>();
  let totalIncome = 0;

  [...transactions]
    .sort((a, b) => {
      const dateComparison = a.transaction_date.localeCompare(
        b.transaction_date
      );

      return dateComparison || a.created_at.localeCompare(b.created_at);
    })
    .forEach((transaction) => {
      const asset = assetById.get(transaction.asset_id);
      const portfolio = portfolioById.get(transaction.portfolio_id);

      if (!asset || !portfolio) {
        return;
      }

      if (transaction.type === "dividend" || transaction.type === "interest") {
        totalIncome += Number(transaction.price);
        return;
      }

      if (transaction.type !== "buy" && transaction.type !== "sell") {
        return;
      }

      const key = `${transaction.portfolio_id}:${transaction.asset_id}`;
      const position = positions.get(key) ?? {
        portfolio_id: portfolio.id,
        portfolio_name: portfolio.name,
        asset_id: asset.id,
        symbol: asset.symbol,
        name: asset.name,
        type: asset.type,
        quantity: 0,
        average_cost: 0,
        invested: 0,
        realized_pnl: 0,
      };
      const quantity = Number(transaction.quantity);
      const price = Number(transaction.price);
      const fees = Number(transaction.fees);

      if (transaction.type === "buy") {
        const nextQuantity = position.quantity + quantity;
        const nextInvested = position.invested + quantity * price + fees;

        position.quantity = nextQuantity;
        position.invested = nextInvested;
        position.average_cost =
          nextQuantity > 0 ? nextInvested / nextQuantity : 0;
      } else {
        const soldQuantity = Math.min(quantity, position.quantity);
        const costBasis = soldQuantity * position.average_cost;
        const proceeds = soldQuantity * price - fees;

        position.quantity -= soldQuantity;
        position.invested = position.quantity * position.average_cost;
        position.realized_pnl += proceeds - costBasis;
      }

      positions.set(key, position);
    });

  const holdings = [...positions.values()]
    .filter((holding) => holding.quantity > 0)
    .sort((a, b) => b.invested - a.invested);

  return {
    totalInvested: holdings.reduce(
      (total, holding) => total + holding.invested,
      0
    ),
    holdingsCount: holdings.length,
    totalIncome,
    holdings,
  };
}
