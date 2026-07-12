import { NextResponse } from "next/server";
import { universeForScannerType } from "@/lib/market-universe";
import { fetchUniverseQuotes, type NormalizedQuote } from "@/lib/market-providers";
import {
  buildReasons,
  computeAiScore,
  computeActivityScore,
  computeConfidence,
  computeFundamentalProxy,
  computeMomentum,
  computeRisk,
  computeTechnical,
  riskLabel,
  rsi,
} from "@/lib/deterministic-scoring";
import { formatCurrency, formatPrice } from "@/lib/market-format";

// Short revalidation window: same rationale as /api/markets.
export const revalidate = 30;

type ScannerPick = {
  rank: number;
  symbol: string;
  name: string;
  category: string;
  aiScore: number;
  confidence: number;
  risk: string;
  price: string;
  change24h: number;
  volume: string;
  marketCap: string;
  momentum: number;
  newsScore: number;
  technical: number;
  fundamental: number;
  reason: string[];
};

function toPick(quote: NormalizedQuote): ScannerPick {
  const risk = computeRisk(quote.change24h);
  const rsiValue = quote.series && quote.series.closes.length > 20 ? rsi(quote.series.closes) : null;

  return {
    rank: 0,
    symbol: quote.symbol,
    name: quote.name,
    category: quote.category,
    aiScore: computeAiScore(quote.change24h, quote.category === "Crypto" ? 5 : 0),
    confidence: computeConfidence(quote.volume, quote.marketCap),
    risk: riskLabel(risk),
    price: formatPrice(quote.price),
    change24h: Number(quote.change24h.toFixed(2)),
    volume: formatCurrency(quote.volume),
    marketCap: formatCurrency(quote.marketCap),
    momentum: computeMomentum(quote.change24h),
    // Proxy for real-time trading activity — no licensed news provider is integrated yet.
    newsScore: computeActivityScore(quote.volume, quote.marketCap),
    technical: computeTechnical(quote.change24h, quote.series),
    // Proxy from market-cap scale — no licensed fundamentals provider is integrated yet.
    fundamental: computeFundamentalProxy(quote.marketCap),
    reason: buildReasons({ changePct: quote.change24h, volume: quote.volume, marketCap: quote.marketCap, rsiValue }),
  };
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const type = (searchParams.get("type") || "all").toLowerCase();
    const period = searchParams.get("period") || "7d";
    const sort = searchParams.get("sort") || "highestAi";

    const universe = universeForScannerType(type);
    const quotes = await fetchUniverseQuotes(universe);

    if (quotes.length === 0) {
      return NextResponse.json({ error: "Data unavailable" }, { status: 503 });
    }

    const entries = quotes.map((quote) => ({ quote, pick: toPick(quote) }));

    if (sort === "highestMomentum") entries.sort((a, b) => b.pick.momentum - a.pick.momentum);
    else if (sort === "lowestRisk") entries.sort((a, b) => (a.pick.risk === "Low" ? -1 : a.pick.risk === "Moderate" ? 0 : 1) - (b.pick.risk === "Low" ? -1 : b.pick.risk === "Moderate" ? 0 : 1));
    else if (sort === "highestVolume") entries.sort((a, b) => b.quote.volume - a.quote.volume);
    else if (sort === "mostTrending") entries.sort((a, b) => b.pick.newsScore - a.pick.newsScore);
    else entries.sort((a, b) => b.pick.aiScore - a.pick.aiScore);

    const picks = entries.map((entry, index) => ({ ...entry.pick, rank: index + 1 }));

    return NextResponse.json({ period, sort, type, picks });
  } catch {
    return NextResponse.json({ error: "Data unavailable" }, { status: 503 });
  }
}
