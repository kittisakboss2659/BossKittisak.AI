import "server-only";
import { computeBossScore, INVESTMENT_RISK_DISCLOSURE, type DataQuality } from "@/lib/deterministic-scoring";
import { createClient } from "@/lib/supabase/server";
import { getAIProvider, isAIConfigured } from "@/lib/integrations/ai-provider";
import { getNewsProvider, isNewsConfigured } from "@/lib/integrations/news-provider";
import { summarizeNewsWithSentiment, type NewsSentiment } from "@/lib/ai/news-intelligence";

export type AssetAnalysisData = {
  name: string;
  symbol: string;
  category: string;
  currentPrice: string;
  change: number;
  marketCap?: string;
  volume?: string;
  aiScore: number;
  confidence: number;
  methodologyVersion: string;
  computedAt: string;
  dataQuality: DataQuality;
  disclosure: string;
  aiSummary: string;
  strengths: string[];
  risksList: string[];
  bullCase: string[];
  bearCase: string[];
  catalysts: string[];
  recommendation: string;
  aiAvailable: boolean;
  aiProvider: string;
  aiReasoning: string;
  supports: { s1: string; s2: string };
  resistances: { r1: string; r2: string };
  risk: number;
  riskLabel: string;
  news: Array<{ title: string; source: string; time: string }>;
  newsSentiment: NewsSentiment | null;
  newsSummary: string | null;
  indicators: Array<{ label: string; value: string }>;
  relatedAssets: Array<{ name: string; symbol: string; price: string }>;
};

type MarketData = {
  name: string;
  symbol: string;
  currentPrice: number;
  change: number;
  volume: number;
  marketCap?: number;
  series: { closes: number[]; volumes: number[] };
};

type YahooChartResponse = {
  chart?: {
    result?: Array<{
      meta?: {
        shortName?: string;
        symbol?: string;
        regularMarketPrice?: number;
        chartPreviousClose?: number;
        regularMarketVolume?: number;
      };
      indicators?: { quote?: Array<{ close?: Array<number | null>; volume?: Array<number | null> }> };
    }>;
  };
};

function formatCurrency(value: number) {
  if (value >= 1_000_000_000_000) return `$${(value / 1_000_000_000_000).toFixed(2)}T`;
  if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(2)}B`;
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  return `$${value.toFixed(2)}`;
}

function formatPrice(value: number) {
  if (value >= 1000) return `$${value.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
  if (value >= 1) return `$${value.toFixed(2)}`;
  return `$${value.toFixed(6)}`;
}

function inferAsset(symbol: string) {
  const normalized = symbol.toLowerCase();

  if (["btc", "bitcoin", "eth", "ethereum", "sol", "solana", "pepe"].includes(normalized)) {
    return {
      type: "Crypto",
      name: normalized === "btc" || normalized === "bitcoin" ? "Bitcoin" : normalized === "eth" || normalized === "ethereum" ? "Ethereum" : normalized === "sol" || normalized === "solana" ? "Solana" : "Pepe",
      key: normalized === "btc" || normalized === "bitcoin" ? "bitcoin" : normalized === "eth" || normalized === "ethereum" ? "ethereum" : normalized === "sol" || normalized === "solana" ? "solana" : "pepe",
      provider: "coingecko" as const,
    };
  }

  if (["xauusd", "gold", "gc=f", "xau"].includes(normalized)) {
    return {
      type: "Gold",
      name: "Gold",
      key: "GC=F",
      provider: "yahoo" as const,
    };
  }

  if (["eurusd", "usdthb", "eurusd=x", "usdtbh"].includes(normalized)) {
    return {
      type: "Forex",
      name: normalized.includes("eurusd") ? "EUR/USD" : "USD/THB",
      key: normalized.includes("eurusd") ? "EURUSD=X" : "USDTHB=XBKK",
      provider: "yahoo" as const,
    };
  }

  if (["aapl", "msft", "nvda", "tsla", "spy", "qqq"].includes(normalized)) {
    return {
      type: normalized === "spy" || normalized === "qqq" ? "ETF" : "US Stock",
      name: normalized === "aapl" ? "Apple" : normalized === "msft" ? "Microsoft" : normalized === "nvda" ? "NVIDIA" : normalized === "tsla" ? "Tesla" : normalized === "spy" ? "SPDR S&P 500 ETF Trust" : "Invesco NASDAQ 100 ETF",
      key: normalized.toUpperCase(),
      provider: "yahoo" as const,
    };
  }

  if (["aot", "ptt", "cpall", "sce"].includes(normalized)) {
    return {
      type: "Thai Stock",
      name: normalized === "aot" ? "Airports of Thailand" : normalized === "ptt" ? "PTT Public Company" : normalized === "cpall" ? "CP All" : "Siam Cement",
      key: normalized === "aot" ? "AOT.BK" : normalized === "ptt" ? "PTT.BK" : normalized === "cpall" ? "CPALL.BK" : "SCC.BK",
      provider: "yahoo" as const,
    };
  }

  if (["005930", "005930.ks", "skhynix", "000660", "000660.ks"].includes(normalized)) {
    return {
      type: "Korea Stock",
      name: normalized.includes("005930") ? "Samsung Electronics" : "SK Hynix",
      key: normalized.includes("005930") ? "005930.KS" : "000660.KS",
      provider: "yahoo" as const,
    };
  }

  return {
    type: "US Stock",
    name: symbol.toUpperCase(),
    key: symbol.toUpperCase(),
    provider: "yahoo" as const,
  };
}

async function fetchYahooFinance(symbol: string): Promise<MarketData> {
  // request longer history to compute indicators
  const response = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=120d`, {
    headers: {
      "User-Agent": "Mozilla/5.0",
      Accept: "application/json",
    },
  });

  if (!response.ok) throw new Error("Yahoo request failed");
  const payload = (await response.json()) as YahooChartResponse;
  const result = payload.chart?.result?.[0];
  const meta = result?.meta;
  const indicators = result?.indicators ?? {};
  const quotes = indicators.quote?.[0] ?? {};
  const closes = (quotes.close ?? []).filter((value): value is number => typeof value === "number");
  const volumes = (quotes.volume ?? []).filter((value): value is number => typeof value === "number");

  if (!meta || closes.length === 0) throw new Error("No Yahoo data");

  const currentPrice = closes[closes.length - 1] ?? meta.regularMarketPrice ?? 1;
  const previousClose = closes[Math.max(0, closes.length - 2)] ?? meta.chartPreviousClose ?? currentPrice;
  const change = previousClose > 0 ? ((currentPrice - previousClose) / previousClose) * 100 : 0;

  return {
    name: meta.shortName ?? symbol,
    symbol: meta.symbol ?? symbol,
    currentPrice,
    change,
    volume: volumes[volumes.length - 1] ?? meta.regularMarketVolume ?? 0,
    series: { closes, volumes },
  };
}

async function fetchCrypto(symbol: string): Promise<MarketData> {
  // fetch markets for immediate data
  const response = await fetch(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${symbol}&order=market_cap_desc&per_page=100&page=1&sparkline=false`, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("CoinGecko request failed");
  const data = (await response.json()) as Array<{
    id: string;
    name: string;
    symbol: string;
    current_price: number;
    price_change_percentage_24h: number;
    market_cap: number;
    total_volume: number;
  }>;
  const coin = data[0];
  if (!coin) throw new Error("No crypto data");

  // fetch market chart for history
  const chartRes = await fetch(`https://api.coingecko.com/api/v3/coins/${coin.id}/market_chart?vs_currency=usd&days=120&interval=daily`, {
    headers: { Accept: "application/json" },
  });
  const chart = chartRes.ok
    ? (await chartRes.json()) as { prices?: Array<[number, number]>; total_volumes?: Array<[number, number]> }
    : null;
  const prices = chart?.prices?.map((point) => point[1]) ?? [];
  const volumes = chart?.total_volumes?.map((point) => point[1]) ?? [];

  return {
    name: coin.name,
    symbol: coin.symbol.toUpperCase(),
    currentPrice: coin.current_price,
    change: coin.price_change_percentage_24h,
    volume: coin.total_volume,
    marketCap: coin.market_cap,
    series: { closes: prices, volumes },
  };
}

/** Lightweight real-price lookup for a symbol — reuses the same provider
 * inference and fetch logic as getAssetAnalysisData, without the extra
 * indicator/news computation. Used by the portfolio ledger to value holdings.
 * Returns null (never a fabricated price) if the provider is unavailable. */
export async function getLivePrice(symbol: string): Promise<{ price: number; change: number } | null> {
  const asset = inferAsset(symbol);
  try {
    const marketData = asset.provider === "coingecko" ? await fetchCrypto(asset.key) : await fetchYahooFinance(asset.key);
    return { price: marketData.currentPrice, change: marketData.change };
  } catch {
    return null;
  }
}

export async function getAssetAnalysisData(symbol: string): Promise<AssetAnalysisData | null> {
  const asset = inferAsset(symbol);

  try {
    const marketData = asset.provider === "coingecko"
      ? await fetchCrypto(asset.key)
      : await fetchYahooFinance(asset.key);

    const currentPrice = marketData.currentPrice;
    const change = marketData.change;
    const support = currentPrice * 0.95;
    const resistance = currentPrice * 1.05;

    const bossScore = computeBossScore({
      changePct: change,
      volume: marketData.volume,
      marketCap: marketData.marketCap ?? 0,
      category: asset.type,
      series: marketData.series,
    });
    const { score: aiScore, confidence, risk, riskLabel: riskLabelValue, methodologyVersion, computedAt, components } = bossScore;

    void logBossScoreSnapshot(marketData.symbol, asset.type, bossScore);

    // Real news only — the provider returns [] (never fabricated headlines)
    // until NEWS_API_KEY is configured. See lib/integrations/news-provider.ts.
    const articles = await getNewsProvider().fetchArticles(marketData.symbol);
    const news = articles.slice(0, 5).map((article) => ({
      title: article.title,
      source: article.source,
      time: new Date(article.publishedAt).toLocaleString("en-US"),
    }));

    // Ready-but-dormant: only runs once both NEWS_API_KEY and GEMINI_API_KEY
    // are configured. Never summarizes fabricated news.
    const newsIntel =
      isNewsConfigured() && isAIConfigured() && process.env.GEMINI_API_KEY
        ? await summarizeNewsWithSentiment(marketData.symbol, articles, process.env.GEMINI_API_KEY).catch(() => null)
        : null;

    // compute technical indicators if series available
    const series = marketData.series;

    // Real related-asset prices only — fetched live, never hardcoded. An
    // entry is omitted (not faked) if its live price can't be fetched.
    const relatedCandidates = asset.type.includes("Crypto")
      ? [{ name: "Ethereum", symbol: "ETH" }, { name: "Solana", symbol: "SOL" }]
      : asset.type.includes("Forex")
        ? [{ name: "Gold", symbol: "XAUUSD" }, { name: "USD/THB", symbol: "USDTHB" }]
        : asset.type.includes("Gold")
          ? [{ name: "EUR/USD", symbol: "EURUSD" }, { name: "Bitcoin", symbol: "BTC" }]
          : [{ name: "S&P 500", symbol: "SPY" }, { name: "NASDAQ", symbol: "QQQ" }];

    const relatedAssets = (
      await Promise.all(
        relatedCandidates.map(async (candidate) => {
          const live = await getLivePrice(candidate.symbol);
          return live ? { name: candidate.name, symbol: candidate.symbol, price: formatPrice(live.price) } : null;
        }),
      )
    ).filter((entry): entry is { name: string; symbol: string; price: string } => entry !== null);

    function ema(values: number[], period: number) {
      if (!values || values.length === 0) return null;
      const k = 2 / (period + 1);
      let emaPrev = values.slice(0, period).reduce((a, b) => a + b, 0) / Math.max(period, values.length);
      for (let i = period; i < values.length; i++) {
        emaPrev = values[i] * k + emaPrev * (1 - k);
      }
      return emaPrev;
    }

    function rsi(values: number[], period = 14) {
      if (!values || values.length <= period) return null;
      let gains = 0;
      let losses = 0;
      for (let i = 1; i <= period; i++) {
        const diff = values[i] - values[i - 1];
        if (diff > 0) gains += diff; else losses += Math.abs(diff);
      }
      let avgGain = gains / period;
      let avgLoss = losses / period;
      for (let i = period + 1; i < values.length; i++) {
        const diff = values[i] - values[i - 1];
        avgGain = (avgGain * (period - 1) + Math.max(diff, 0)) / period;
        avgLoss = (avgLoss * (period - 1) + Math.max(-diff, 0)) / period;
      }
      const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
      const rsiVal = 100 - 100 / (1 + rs);
      return Math.round(rsiVal);
    }

    function macd(values: number[]) {
      if (!values || values.length === 0) return null;
      const ema12 = ema(values, 12) ?? 0;
      const ema26 = ema(values, 26) ?? 0;
      const macdLine = ema12 - ema26;
      // build macd signal by computing EMA of macdLine over 9 periods - approximate using values
      return macdLine;
    }

    let indicators = [] as Array<{ label: string; value: string }>;

    if (series && series.closes && series.closes.length > 30) {
      const closes: number[] = series.closes;
      const vols: number[] = series.volumes ?? [];

      const rsiVal = rsi(closes);
      const ema20 = ema(closes, 20);
      const ema50 = ema(closes, 50);
      const ema200 = ema(closes, 200);
      const macdVal = macd(closes);

      const avgVol = vols.length ? vols.slice(-30).reduce((a, b) => a + b, 0) / Math.min(30, vols.length) : undefined;
      const lastVol = vols.length ? vols[vols.length - 1] : undefined;
      const volumeTrend = avgVol && lastVol ? (lastVol > avgVol * 1.1 ? "Increasing" : lastVol < avgVol * 0.9 ? "Decreasing" : "Stable") : "N/A";

      indicators = [
        { label: "RSI", value: rsiVal !== null ? `${rsiVal}` : "N/A" },
        { label: "MACD", value: macdVal !== null ? `${macdVal > 0 ? "Bullish" : "Bearish"}` : "N/A" },
        { label: "EMA20", value: ema20 ? formatPrice(ema20) : "N/A" },
        { label: "EMA50", value: ema50 ? formatPrice(ema50) : "N/A" },
        { label: "EMA200", value: ema200 ? formatPrice(ema200) : "N/A" },
        { label: "Volume Trend", value: volumeTrend },
      ];

      // supports/resistances from recent lows/highs
      // S1/R1 are nearest to the current price, S2/R2 are further away
      const last30 = closes.slice(-30);
      const sorted = [...last30].sort((a, b) => a - b);
      const s1 = sorted[3] ?? sorted[1] ?? sorted[0];
      const s2 = sorted[1] ?? sorted[0];
      const r1 = sorted[sorted.length - 4] ?? sorted[sorted.length - 2] ?? sorted[sorted.length - 1];
      const r2 = sorted[sorted.length - 2] ?? sorted[sorted.length - 1];

      // strengths and risks based on indicators
      const strengths: string[] = [];
      const risksList: string[] = [];
      if (rsiVal !== null && rsiVal > 60) strengths.push("Momentum: RSI shows bullish momentum");
      if (ema20 && ema50 && ema20 > ema50) strengths.push("Trend: Short-term trend above mid-term EMA");
      if (macdVal !== null && macdVal > 0) strengths.push("MACD: Positive momentum signal");
      if (rsiVal !== null && rsiVal < 40) risksList.push("Momentum: RSI shows bearish pressure");
      if (ema20 && ema50 && ema20 < ema50) risksList.push("Trend: Short-term trend below mid-term EMA");
      if (macdVal !== null && macdVal < 0) risksList.push("MACD: Negative momentum signal");

      const supportsOut = { s1: formatPrice(s1), s2: formatPrice(s2) };
      const resistancesOut = { r1: formatPrice(r1), r2: formatPrice(r2) };

      const { narrative, available: aiAvailable, provider: aiProvider } = await getAIProvider().generateAssetNarrative({
        symbol: marketData.symbol,
        name: marketData.name,
        category: asset.type,
        currentPrice: formatPrice(currentPrice),
        changePct: change,
        bossScore: aiScore,
        confidence,
        risk,
        riskLabel: riskLabelValue,
        indicators,
        supports: supportsOut,
        resistances: resistancesOut,
      });

      return {
        name: marketData.name,
        symbol: marketData.symbol,
        category: asset.type,
        currentPrice: formatPrice(currentPrice),
        change,
        marketCap: asset.provider === "coingecko" ? formatCurrency(marketData.marketCap ?? 0) : undefined,
        volume: formatCurrency(marketData.volume),
        aiScore,
        confidence,
        methodologyVersion,
        computedAt,
        dataQuality: components.dataQuality,
        disclosure: INVESTMENT_RISK_DISCLOSURE,
        aiSummary: narrative?.summary ?? "AI analysis unavailable.",
        strengths,
        risksList,
        bullCase: narrative?.bullCase ?? [],
        bearCase: narrative?.bearCase ?? [],
        catalysts: narrative?.catalysts ?? [],
        recommendation: narrative?.recommendation ?? "Unavailable",
        aiAvailable,
        aiProvider,
        aiReasoning: narrative?.reasoning ?? "",
        supports: supportsOut,
        resistances: resistancesOut,
        risk,
        riskLabel: riskLabelValue,
        news,
        newsSentiment: newsIntel?.sentiment ?? null,
        newsSummary: newsIntel?.summary ?? null,
        indicators,
        relatedAssets,
      };
    }

    // fallback if no series
    const indicatorsSimple = [
      { label: "RSI", value: `${Math.max(20, Math.min(80, Math.round(50 + change * 1.2)))}` },
      { label: "MACD", value: change >= 0 ? "Bullish" : "Bearish" },
      { label: "EMA20", value: formatPrice(currentPrice * 0.99) },
      { label: "EMA50", value: formatPrice(currentPrice * 0.98) },
      { label: "EMA200", value: formatPrice(currentPrice * 0.95) },
      { label: "Volume Trend", value: change >= 0 ? "Increasing" : "Decreasing" },
    ];

    const supports = { s1: formatPrice(support), s2: formatPrice(support * 0.98) };
    const resistances = { r1: formatPrice(resistance), r2: formatPrice(resistance * 1.02) };

    const { narrative, available: aiAvailable, provider: aiProvider } = await getAIProvider().generateAssetNarrative({
      symbol: marketData.symbol,
      name: marketData.name,
      category: asset.type,
      currentPrice: formatPrice(currentPrice),
      changePct: change,
      bossScore: aiScore,
      confidence,
      risk,
      riskLabel: riskLabelValue,
      indicators: indicatorsSimple,
      supports,
      resistances,
    });

    return {
      name: marketData.name,
      symbol: marketData.symbol,
      category: asset.type,
      currentPrice: formatPrice(currentPrice),
      change,
      marketCap: asset.provider === "coingecko" ? formatCurrency(marketData.marketCap ?? 0) : undefined,
      volume: formatCurrency(marketData.volume),
      aiScore,
      confidence,
      methodologyVersion,
      computedAt,
      dataQuality: components.dataQuality,
      disclosure: INVESTMENT_RISK_DISCLOSURE,
      aiSummary: narrative?.summary ?? "AI analysis unavailable.",
      strengths: [change >= 0 ? `24h price change is positive at ${change.toFixed(2)}%` : `24h price change is negative at ${change.toFixed(2)}%`],
      risksList: [`Risk score is ${risk}/100 (${riskLabelValue})`],
      bullCase: narrative?.bullCase ?? [],
      bearCase: narrative?.bearCase ?? [],
      catalysts: narrative?.catalysts ?? [],
      recommendation: narrative?.recommendation ?? "Unavailable",
      aiAvailable,
      aiProvider,
      aiReasoning: narrative?.reasoning ?? "",
      supports,
      resistances,
      risk,
      riskLabel: riskLabelValue,
      news,
      newsSentiment: newsIntel?.sentiment ?? null,
      newsSummary: newsIntel?.summary ?? null,
      indicators: indicatorsSimple,
      relatedAssets,
    };
  } catch {
    return null;
  }
}

/** Best-effort audit log for Boss Score™ traceability (Sprint 5). Never blocks
 * or fails the analysis response — if the snapshot table/migration isn't
 * available yet, or the write fails for any reason, it's silently skipped. */
async function logBossScoreSnapshot(
  symbol: string,
  category: string,
  bossScore: ReturnType<typeof computeBossScore>,
): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.rpc("log_boss_score_snapshot", {
      p_symbol: symbol,
      p_category: category,
      p_score: bossScore.score,
      p_confidence: bossScore.confidence,
      p_risk: bossScore.risk,
      p_methodology_version: bossScore.methodologyVersion,
      p_components: bossScore.components,
      p_computed_at: bossScore.computedAt,
    });
  } catch {
    // Non-fatal: traceability logging must never break the Analysis page.
  }
}
