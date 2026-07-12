import "server-only";
import { ALL_ASSETS } from "@/lib/market-universe";
import { getLivePrice } from "@/lib/asset-analysis";
import { fetchFearGreedIndex } from "@/lib/market-providers";
import type { PortfolioSummary } from "@/lib/portfolio-summary";

const MAX_SYMBOLS_PER_MESSAGE = 4;

/** Detects which known assets a free-text chat message actually refers to,
 * by symbol or name — never guesses at a symbol that isn't in the app's own
 * tracked universe. Case-insensitive whole-word match only, to avoid a
 * substring like "AI" inside "AI Picks" matching an unrelated ticker. */
function detectMentionedAssets(message: string): typeof ALL_ASSETS {
  const lower = message.toLowerCase();
  const words = new Set(lower.split(/[^a-z0-9]+/).filter(Boolean));
  const matches = ALL_ASSETS.filter((asset) => words.has(asset.symbol.toLowerCase()) || lower.includes(asset.name.toLowerCase()));
  return matches.slice(0, MAX_SYMBOLS_PER_MESSAGE);
}

/** Builds the only grounding data Gemini sees for a chat turn: real live
 * prices for any asset symbols detected in the message, the real Fear & Greed
 * reading if sentiment is asked about, and the caller's real portfolio
 * summary if one was supplied. Every line here traces back to a live fetch
 * or an already-computed value — nothing is synthesized for the prompt. */
export async function buildChatGroundingData(message: string, portfolio: PortfolioSummary | null): Promise<string> {
  const sections: string[] = [];

  const mentioned = detectMentionedAssets(message);
  if (mentioned.length > 0) {
    const quotes = await Promise.all(
      mentioned.map(async (asset) => {
        const live = await getLivePrice(asset.symbol);
        return live ? `${asset.symbol} (${asset.name}): price ${live.price}, 24h change ${live.change.toFixed(2)}%` : `${asset.symbol} (${asset.name}): live price unavailable right now`;
      }),
    );
    sections.push("Live quotes:\n" + quotes.map((q) => `  - ${q}`).join("\n"));
  }

  if (/sentiment|fear|greed|market mood/i.test(message)) {
    const fng = await fetchFearGreedIndex().catch(() => null);
    sections.push(fng ? `Fear & Greed Index: ${fng.value} (${fng.classification})` : "Fear & Greed Index: unavailable right now");
  }

  if (portfolio && /portfolio|my holdings|my positions|allocation|diversif/i.test(message)) {
    const holdingsText = portfolio.holdings.length
      ? portfolio.holdings.map((h) => `  - ${h.symbol}: qty ${h.quantity}, market value ${h.marketValueUsd ?? "unavailable"} USD`).join("\n")
      : "  (no holdings recorded)";
    sections.push(`Caller's real portfolio (base currency ${portfolio.baseCurrency}):\n${holdingsText}\nTotal value: ${portfolio.totalMarketValueUsd.toFixed(2)} USD`);
  }

  return sections.join("\n\n");
}
