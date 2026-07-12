import { NextResponse } from "next/server";
import { universeForMarketsTab } from "@/lib/market-universe";
import { fetchUniverseQuotes, type NormalizedQuote } from "@/lib/market-providers";
import { computeAiScore, computeConfidence, computeRisk, riskLabel } from "@/lib/deterministic-scoring";
import { formatCurrency, formatPrice } from "@/lib/market-format";

// Short revalidation window: this is public, non-personalized market data —
// caching it briefly reduces load on CoinGecko/Yahoo and speeds up repeat
// requests for the same tab/query within the window.
export const revalidate = 30;

type MarketAssetOutput = {
  symbol: string;
  name: string;
  price: string;
  change: number;
  volume: string;
  marketCap: string;
  aiScore: number;
  confidence: number;
  risk: string;
};

function toOutput(quote: NormalizedQuote): MarketAssetOutput {
  const risk = computeRisk(quote.change24h);
  return {
    symbol: quote.symbol,
    name: quote.name,
    price: formatPrice(quote.price),
    change: Number(quote.change24h.toFixed(2)),
    volume: formatCurrency(quote.volume),
    marketCap: formatCurrency(quote.marketCap),
    aiScore: computeAiScore(quote.change24h, quote.category === "Crypto" ? 5 : 0),
    confidence: computeConfidence(quote.volume, quote.marketCap),
    risk: riskLabel(risk),
  };
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const tab = (searchParams.get("tab") || "crypto").toLowerCase();
    const q = (searchParams.get("q") || "").trim().toLowerCase();

    const universe = universeForMarketsTab(tab);
    const quotes = await fetchUniverseQuotes(universe);

    if (quotes.length === 0) {
      return NextResponse.json({ error: "Data unavailable" }, { status: 503 });
    }

    let entries = quotes.map((quote) => ({ quote, output: toOutput(quote) }));
    if (q) {
      entries = entries.filter(
        (entry) => entry.output.symbol.toLowerCase().includes(q) || entry.output.name.toLowerCase().includes(q),
      );
    }

    const topGainers = [...entries].sort((a, b) => b.quote.change24h - a.quote.change24h).slice(0, 10).map((e) => e.output);
    const topLosers = [...entries].sort((a, b) => a.quote.change24h - b.quote.change24h).slice(0, 10).map((e) => e.output);
    const mostActive = [...entries].sort((a, b) => b.quote.volume - a.quote.volume).slice(0, 10).map((e) => e.output);
    const trending = [...entries].sort((a, b) => b.output.aiScore - a.output.aiScore).slice(0, 10).map((e) => e.output);

    return NextResponse.json({ tab, q, topGainers, topLosers, mostActive, trending });
  } catch {
    return NextResponse.json({ error: "Data unavailable" }, { status: 503 });
  }
}
