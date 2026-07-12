import "server-only";
import type { AssetAnalysisContext, ChatContext, PortfolioAdvisorContext } from "@/lib/ai/types";

const GROUNDING_RULE =
  "Only use the facts provided in the data below. Never invent prices, news, dates, or statistics that are not present in the supplied data. If the data is insufficient to answer confidently, say so explicitly instead of guessing.";

/** Serializes real, already-computed data into a compact text block for the
 * model — this is the only "context" Gemini ever sees; nothing here is
 * generated or estimated by the model itself. */
export function buildAssetContext(ctx: AssetAnalysisContext): string {
  const lines = [
    `Symbol: ${ctx.symbol} (${ctx.name})`,
    `Category: ${ctx.category}`,
    `Current price: ${ctx.currentPrice}`,
    `24h change: ${ctx.changePct.toFixed(2)}%`,
    `Boss Score (deterministic, 0-100): ${ctx.bossScore}`,
    `Confidence (deterministic, 0-100): ${ctx.confidence}`,
    `Risk (deterministic, 0-100, ${ctx.riskLabel}): ${ctx.risk}`,
    `Support levels: S1 ${ctx.supports.s1}, S2 ${ctx.supports.s2}`,
    `Resistance levels: R1 ${ctx.resistances.r1}, R2 ${ctx.resistances.r2}`,
    "Technical indicators:",
    ...ctx.indicators.map((i) => `  - ${i.label}: ${i.value}`),
  ];
  return lines.join("\n");
}

export function buildAssetAnalysisPrompt(ctx: AssetAnalysisContext): string {
  return [
    GROUNDING_RULE,
    "",
    "You are Boss AI, a deterministic-first investment analysis assistant. The numeric Boss Score, confidence, and risk values below are already computed by a separate deterministic engine — do not recompute or contradict them. Your job is only to explain and contextualize them in natural language.",
    "",
    buildAssetContext(ctx),
    "",
    "Produce a structured analysis with: a 2-3 sentence summary, 2-4 bull case points, 2-4 bear case points, 2-4 risk factors, 1-3 catalysts to watch, a one-line recommendation (e.g. 'Watch', 'Accumulate on dips', 'Reduce exposure' — never explicit buy/sell financial advice), a confidence score 0-100 for your narrative (independent of the deterministic confidence above), and a short reasoning trace citing which of the supplied indicators drove your conclusions.",
  ].join("\n");
}

export function buildChatPrompt(ctx: ChatContext): string {
  return [
    GROUNDING_RULE,
    "",
    "You are Boss AI, an investment-intelligence assistant embedded in BossKittisak.AI. You can discuss crypto, stocks, portfolio allocation, and risk using only the data provided below. You are not a licensed financial advisor — never give explicit buy/sell instructions or guarantee returns.",
    "",
    "Available data:",
    ctx.groundingData || "(no specific market/portfolio data was fetched for this question)",
    "",
    `User question: ${ctx.message}`,
  ].join("\n");
}

export function buildPortfolioAdvisorPrompt(ctx: PortfolioAdvisorContext): string {
  const lines = [
    GROUNDING_RULE,
    "",
    "You are Boss AI's portfolio advisor. Analyze the real holdings below for diversification, concentration risk, and rebalancing ideas. Never invent a holding that isn't listed. Never give explicit buy/sell instructions — only observations and considerations.",
    "",
    `Base currency: ${ctx.baseCurrency}`,
    "Holdings:",
    ...ctx.holdings.map(
      (h) => `  - ${h.symbol} (${h.assetType}): qty ${h.quantity}, market value ${h.marketValueUsd ?? "unavailable"} USD, unrealized PnL ${h.unrealizedPnL ?? "unavailable"}`,
    ),
    "Allocation by symbol (%):",
    ...ctx.allocation.map((a) => `  - ${a.symbol}: ${a.percent.toFixed(1)}%`),
    ctx.concentration ? `Largest concentration: ${ctx.concentration.symbol} at ${ctx.concentration.percent.toFixed(1)}%` : "No single-asset concentration data available.",
    `Risk distribution: ${ctx.riskDistribution.low} low-risk, ${ctx.riskDistribution.moderate} moderate-risk, ${ctx.riskDistribution.high} high-risk holdings.`,
    "",
    "Produce: a 2-3 sentence summary, a diversification assessment, a concentration warning (or null if none is warranted), 1-4 rebalancing suggestions phrased as considerations (not instructions), and a short reasoning trace.",
  ];
  return lines.join("\n");
}
