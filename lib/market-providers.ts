import "server-only";
import type { UniverseAsset } from "@/lib/market-universe";

export type NormalizedQuote = {
  symbol: string;
  name: string;
  category: string;
  price: number;
  change24h: number;
  volume: number;
  marketCap: number;
  series?: { closes: number[]; volumes: number[] };
};

type CoinGeckoMarketEntry = {
  id: string;
  current_price: number;
  price_change_percentage_24h: number | null;
  total_volume: number;
  market_cap: number;
};

export async function fetchCoinGeckoBatch(assets: UniverseAsset[]): Promise<Map<string, NormalizedQuote>> {
  const result = new Map<string, NormalizedQuote>();
  if (assets.length === 0) return result;

  try {
    const ids = assets.map((asset) => asset.providerId).join(",");
    const response = await fetch(
      `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${ids}&order=market_cap_desc&per_page=${assets.length}&page=1&sparkline=false`,
      { headers: { Accept: "application/json" }, next: { revalidate: 60 } },
    );
    if (!response.ok) return result;

    const data = (await response.json()) as CoinGeckoMarketEntry[];
    for (const asset of assets) {
      const coin = data.find((entry) => entry.id === asset.providerId);
      if (!coin || typeof coin.current_price !== "number") continue;
      result.set(asset.symbol, {
        symbol: asset.symbol,
        name: asset.name,
        category: asset.category,
        price: coin.current_price,
        change24h: coin.price_change_percentage_24h ?? 0,
        volume: coin.total_volume ?? 0,
        marketCap: coin.market_cap ?? 0,
      });
    }
  } catch {
    // Provider unavailable — assets simply won't be present in the result map.
  }

  return result;
}

type YahooChartResponse = {
  chart?: {
    result?: Array<{
      meta?: {
        regularMarketPrice?: number;
        chartPreviousClose?: number;
        regularMarketVolume?: number;
        shortName?: string;
      };
      indicators?: {
        quote?: Array<{ close?: Array<number | null>; volume?: Array<number | null> }>;
      };
    }>;
  };
};

export async function fetchYahooQuote(asset: UniverseAsset): Promise<NormalizedQuote | null> {
  try {
    const response = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(asset.providerId)}?interval=1d&range=3mo`,
      { headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json" }, next: { revalidate: 60 } },
    );
    if (!response.ok) return null;

    const payload = (await response.json()) as YahooChartResponse;
    const result = payload.chart?.result?.[0];
    const meta = result?.meta;
    if (!meta || typeof meta.regularMarketPrice !== "number") return null;

    const quote = result?.indicators?.quote?.[0];
    const closes = (quote?.close ?? []).filter((value): value is number => typeof value === "number");
    const volumes = (quote?.volume ?? []).filter((value): value is number => typeof value === "number");

    const currentPrice = meta.regularMarketPrice;
    // With a multi-month range, `chartPreviousClose` reflects the close before the
    // whole range (e.g. ~3 months ago), not yesterday — use the actual closes series
    // for a correct 24h change, falling back to chartPreviousClose only if needed.
    const previousClose = closes[closes.length - 2] ?? meta.chartPreviousClose ?? currentPrice;
    const change24h = previousClose > 0 ? ((currentPrice - previousClose) / previousClose) * 100 : 0;

    return {
      symbol: asset.symbol,
      name: meta.shortName ?? asset.name,
      category: asset.category,
      price: currentPrice,
      change24h,
      volume: meta.regularMarketVolume ?? volumes[volumes.length - 1] ?? 0,
      marketCap: 0,
      series: closes.length > 0 ? { closes, volumes } : undefined,
    };
  } catch {
    return null;
  }
}

export async function fetchUniverseQuotes(assets: UniverseAsset[]): Promise<NormalizedQuote[]> {
  const coingeckoAssets = assets.filter((asset) => asset.provider === "coingecko");
  const yahooAssets = assets.filter((asset) => asset.provider === "yahoo");

  const [coingeckoResults, yahooResults] = await Promise.all([
    fetchCoinGeckoBatch(coingeckoAssets),
    Promise.all(yahooAssets.map((asset) => fetchYahooQuote(asset))),
  ]);

  const quotes: NormalizedQuote[] = [];
  for (const asset of coingeckoAssets) {
    const quote = coingeckoResults.get(asset.symbol);
    if (quote) quotes.push(quote);
  }
  for (const quote of yahooResults) {
    if (quote) quotes.push(quote);
  }
  return quotes;
}

export type FearGreedIndex = {
  value: number;
  classification: string;
  timestamp: string;
};

export async function fetchFearGreedIndex(): Promise<FearGreedIndex | null> {
  try {
    const response = await fetch("https://api.alternative.me/fng/?limit=1", { next: { revalidate: 3600 } });
    if (!response.ok) return null;

    const payload = (await response.json()) as {
      data?: Array<{ value: string; value_classification: string; timestamp: string }>;
    };
    const entry = payload.data?.[0];
    if (!entry) return null;

    const value = Number(entry.value);
    if (!Number.isFinite(value)) return null;

    return { value, classification: entry.value_classification, timestamp: entry.timestamp };
  } catch {
    return null;
  }
}
