import { NextResponse } from "next/server";
import { CRYPTO, DIVIDEND_STOCKS, MEME, US_STOCKS, type UniverseAsset } from "@/lib/market-universe";
import { fetchUniverseQuotes, type NormalizedQuote } from "@/lib/market-providers";
import {
  buildReasons,
  computeAiScore,
  computeBreakout,
  computeConfidence,
  computeRelativeStrength,
  computeRisk,
  computeVolumeSurge,
  macdSignal,
  riskLabel,
  rsi,
} from "@/lib/deterministic-scoring";
import { formatCurrency, formatPrice } from "@/lib/market-format";

// Short revalidation window: same rationale as /api/markets.
export const revalidate = 30;

type Category = "crypto" | "meme" | "stocks" | "momentum" | "dividend";

type Pick = {
  rank: number;
  name: string;
  symbol: string;
  price: string;
  change24h: number;
  aiScore: number;
  confidence: number;
  risk: "Low" | "Moderate" | "High";
  marketCap?: string;
  volume?: string;
  reason: string[];
  relativeStrength?: string | null;
  volumeSurge?: string | null;
  breakout?: string | null;
  rsi?: number | null;
  macd?: string | null;
};

function universeForCategory(category: Category): UniverseAsset[] {
  switch (category) {
    case "crypto":
      return CRYPTO;
    case "meme":
      return MEME;
    case "stocks":
      return US_STOCKS;
    case "momentum":
      return US_STOCKS;
    case "dividend":
      return DIVIDEND_STOCKS;
    default:
      return CRYPTO;
  }
}

function basePick(quote: NormalizedQuote): Omit<Pick, "rank"> {
  const risk = computeRisk(quote.change24h);
  const rsiValue = quote.series && quote.series.closes.length > 20 ? rsi(quote.series.closes) : null;

  return {
    name: quote.name,
    symbol: quote.symbol,
    price: formatPrice(quote.price),
    change24h: Number(quote.change24h.toFixed(2)),
    aiScore: computeAiScore(quote.change24h, quote.category === "Crypto" ? 5 : 0),
    confidence: computeConfidence(quote.volume, quote.marketCap),
    risk: riskLabel(risk),
    marketCap: quote.marketCap > 0 ? formatCurrency(quote.marketCap) : undefined,
    volume: quote.volume > 0 ? formatCurrency(quote.volume) : undefined,
    reason: buildReasons({ changePct: quote.change24h, volume: quote.volume, marketCap: quote.marketCap, rsiValue }),
  };
}

function buildMomentumExtras(quote: NormalizedQuote): Pick {
  const rsiValue = quote.series && quote.series.closes.length > 20 ? rsi(quote.series.closes) : null;
  const macd = quote.series && quote.series.closes.length > 26 ? macdSignal(quote.series.closes) : null;

  return {
    rank: 0,
    ...basePick(quote),
    relativeStrength: computeRelativeStrength(quote.price, quote.series),
    volumeSurge: computeVolumeSurge(quote.volume, quote.series),
    breakout: computeBreakout(quote.price, quote.series),
    rsi: rsiValue,
    macd,
  };
}

async function buildPicks(category: Category): Promise<Pick[]> {
  const universe = universeForCategory(category);
  const quotes = await fetchUniverseQuotes(universe);
  if (quotes.length === 0) return [];

  const picks: Pick[] = category === "momentum"
    ? quotes.map((quote) => buildMomentumExtras(quote))
    : quotes.map((quote) => ({ rank: 0, ...basePick(quote) }));

  const sorted = category === "momentum"
    ? [...picks].sort((a, b) => b.change24h - a.change24h)
    : category === "dividend"
      ? [...picks].sort((a, b) => (a.risk === "Low" ? -1 : a.risk === "Moderate" ? 0 : 1) - (b.risk === "Low" ? -1 : b.risk === "Moderate" ? 0 : 1))
      : [...picks].sort((a, b) => b.aiScore - a.aiScore);

  return sorted.slice(0, 3).map((pick, index) => ({ ...pick, rank: index + 1 }));
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = (searchParams.get("category") || "crypto").toLowerCase() as Category;
  const period = searchParams.get("period") || "7d";

  const validCategories: Category[] = ["crypto", "meme", "stocks", "momentum", "dividend"];
  if (!validCategories.includes(category)) {
    return NextResponse.json({ error: "Unsupported category" }, { status: 400 });
  }

  try {
    const picks = await buildPicks(category);
    if (picks.length === 0) {
      return NextResponse.json({ error: "Data unavailable" }, { status: 503 });
    }
    return NextResponse.json({ period, picks });
  } catch {
    return NextResponse.json({ error: "Data unavailable" }, { status: 503 });
  }
}
