import "server-only";
import { createClient } from "@/lib/supabase/server";
import { computeCashBalances, computeHoldings, type LedgerTransaction } from "@/lib/portfolio-ledger";
import { getLivePrice } from "@/lib/asset-analysis";
import { convertToUsd } from "@/lib/currency";
import { computeRisk, riskLabel, INVESTMENT_RISK_DISCLOSURE } from "@/lib/deterministic-scoring";
import { getAIProvider } from "@/lib/integrations/ai-provider";

export type PricedHolding = {
  symbol: string;
  name: string;
  assetType: string;
  currency: string;
  quantity: number;
  averageCost: number;
  costBasis: number;
  realizedPnL: number;
  currentPrice: number | null;
  change24h: number | null;
  marketValue: number | null;
  unrealizedPnL: number | null;
  marketValueUsd: number | null;
  conversionSource: string | null;
};

export type PortfolioAdvisor = {
  statements: string[];
  riskDistribution: { low: number; moderate: number; high: number };
  disclosure: string;
  aiNarrative: {
    summary: string;
    diversification: string;
    concentrationWarning: string | null;
    rebalancingSuggestions: string[];
    reasoning: string;
  } | null;
  aiAvailable: boolean;
  aiProvider: string;
};

export type PortfolioSummary = {
  baseCurrency: string;
  holdings: PricedHolding[];
  cashBalances: ReturnType<typeof computeCashBalances>;
  allocation: Array<{ symbol: string; percent: number }>;
  concentration: { symbol: string; percent: number } | null;
  totalMarketValueUsd: number;
  unpricedSymbols: string[];
  unconvertedSymbols: string[];
  advisor: PortfolioAdvisor;
  asOf: string;
};

/** Single computation of holdings + valuation + advisor statements, backed by
 * exactly one live-price lookup per unique symbol. Both /api/portfolio/holdings
 * and /api/portfolio/advisor read from this same function — callers should
 * fetch it once per page load rather than hitting both endpoints, since each
 * call re-fetches live prices for every holding. */
export async function getPortfolioSummary(userId: string): Promise<PortfolioSummary | null> {
  const supabase = await createClient();
  const { data: portfolio, error: portfolioError } = await supabase
    .from("portfolios")
    .select("id, base_currency")
    .eq("user_id", userId)
    .eq("is_default", true)
    .single();
  if (portfolioError || !portfolio) return null;

  const { data: rows, error: txError } = await supabase
    .from("portfolio_transactions")
    .select("id, symbol, name, asset_type, transaction_type, quantity_delta, price, fee, cash_delta, currency, occurred_at")
    .eq("portfolio_id", portfolio.id);
  if (txError) return null;

  const transactions: LedgerTransaction[] = (rows ?? []).map((row) => ({
    id: row.id,
    symbol: row.symbol,
    name: row.name,
    assetType: row.asset_type,
    transactionType: row.transaction_type,
    quantityDelta: Number(row.quantity_delta),
    price: Number(row.price),
    fee: Number(row.fee),
    cashDelta: Number(row.cash_delta),
    currency: row.currency,
    occurredAt: row.occurred_at,
  }));

  const holdings = computeHoldings(transactions);
  const cashBalances = computeCashBalances(transactions);

  const priced: PricedHolding[] = await Promise.all(
    holdings.map(async (holding) => {
      const quote = await getLivePrice(holding.symbol);
      const converted = quote ? await convertToUsd(quote.price * holding.quantity, holding.currency) : null;
      return {
        ...holding,
        currentPrice: quote?.price ?? null,
        change24h: quote?.change ?? null,
        marketValue: quote ? quote.price * holding.quantity : null,
        unrealizedPnL: quote ? (quote.price - holding.averageCost) * holding.quantity : null,
        marketValueUsd: converted?.amountUsd ?? null,
        conversionSource: converted?.source ?? null,
      };
    }),
  );

  const totalMarketValueUsd = priced.reduce((sum, holding) => sum + (holding.marketValueUsd ?? 0), 0);
  const unpricedSymbols = priced.filter((holding) => holding.currentPrice === null).map((holding) => holding.symbol);
  const unconvertedSymbols = priced.filter((holding) => holding.currentPrice !== null && holding.marketValueUsd === null).map((holding) => holding.symbol);

  const allocation = priced
    .filter((holding) => holding.marketValueUsd !== null)
    .map((holding) => ({
      symbol: holding.symbol,
      percent: totalMarketValueUsd > 0 ? Math.round(((holding.marketValueUsd ?? 0) / totalMarketValueUsd) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.percent - a.percent);

  const concentration = allocation[0] ?? null;
  const baseCurrency = portfolio.base_currency;

  // Advisor statements: template-based and grounded entirely in the figures
  // computed above — no generative AI (that's Sprint 6, blocked).
  const riskDistribution = { low: 0, moderate: 0, high: 0 };
  for (const holding of priced) {
    const label = riskLabel(computeRisk(holding.change24h ?? 0));
    if (label === "Low") riskDistribution.low += 1;
    else if (label === "Moderate") riskDistribution.moderate += 1;
    else riskDistribution.high += 1;
  }

  const statements: string[] = [];
  if (priced.length === 0) {
    statements.push("No holdings recorded yet. Add transactions to receive a grounded portfolio review.");
  } else {
    statements.push(`Your portfolio holds ${priced.length} position${priced.length === 1 ? "" : "s"} with a combined market value of $${Math.round(totalMarketValueUsd * 100) / 100}.`);

    if (concentration && concentration.percent >= 40) {
      statements.push(`${concentration.symbol} makes up ${concentration.percent}% of your priced holdings — this is a concentrated position; a single asset's move will have an outsized effect on your portfolio.`);
    } else if (concentration) {
      statements.push(`Your largest position, ${concentration.symbol}, is ${concentration.percent}% of your priced holdings — diversification looks reasonable.`);
    }

    if (riskDistribution.high > 0) {
      statements.push(`${riskDistribution.high} of your holdings currently show high 24h volatility.`);
    }

    const totalCash = cashBalances.reduce((sum, balance) => (balance.currency === baseCurrency ? sum + balance.balance : sum), 0);
    if (totalCash > 0) {
      statements.push(`You are holding ${baseCurrency} ${totalCash.toLocaleString()} in recorded cash.`);
    }

    if (unpricedSymbols.length > 0) {
      statements.push(`Live pricing is temporarily unavailable for: ${unpricedSymbols.join(", ")}. These are excluded from allocation and risk figures above.`);
    }
  }

  // AI narrative layer: additive on top of the deterministic statements
  // above, which remain the source of truth if AI is unavailable or fails.
  let aiNarrative: PortfolioAdvisor["aiNarrative"] = null;
  let aiAvailable = false;
  let aiProvider = "unavailable";
  if (priced.length > 0) {
    const result = await getAIProvider().generatePortfolioNarrative({
      baseCurrency,
      holdings: priced.map((h) => ({ symbol: h.symbol, assetType: h.assetType, quantity: h.quantity, marketValueUsd: h.marketValueUsd, unrealizedPnL: h.unrealizedPnL })),
      allocation,
      concentration,
      riskDistribution,
    });
    aiNarrative = result.narrative;
    aiAvailable = result.available;
    aiProvider = result.provider;
  }

  return {
    baseCurrency,
    holdings: priced,
    cashBalances,
    allocation,
    concentration,
    totalMarketValueUsd: Math.round(totalMarketValueUsd * 100) / 100,
    unpricedSymbols,
    unconvertedSymbols,
    advisor: { statements, riskDistribution, disclosure: INVESTMENT_RISK_DISCLOSURE, aiNarrative, aiAvailable, aiProvider },
    asOf: new Date().toISOString(),
  };
}
