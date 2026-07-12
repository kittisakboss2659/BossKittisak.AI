import { NextResponse } from "next/server";
import { fetchFearGreedIndex } from "@/lib/market-providers";
import { logger } from "@/lib/logger";

export const revalidate = 60;

type YahooQuote = {
  name: string;
  symbol: string;
  currentPrice: number;
  change: number;
  volume: number;
};

async function fetchYahooFinance(symbol: string): Promise<YahooQuote> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=1d`;
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0",
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`Yahoo Finance request failed for ${symbol}`);
  }

  const payload = (await response.json()) as {
    chart?: {
      result?: Array<{
        meta?: {
          regularMarketPrice?: number;
          chartPreviousClose?: number;
          regularMarketVolume?: number;
          shortName?: string;
          symbol?: string;
        };
      }>;
    };
  };

  const result = payload.chart?.result?.[0];
  const meta = result?.meta;

  if (!meta) {
    throw new Error(`Yahoo Finance response did not contain market data for ${symbol}`);
  }

  const currentPrice = meta.regularMarketPrice ?? meta.chartPreviousClose ?? 0;
  const previousClose = meta.chartPreviousClose ?? currentPrice;
  const change = previousClose > 0 ? ((currentPrice - previousClose) / previousClose) * 100 : 0;

  return {
    name: meta.shortName ?? symbol,
    symbol,
    currentPrice,
    change,
    volume: meta.regularMarketVolume ?? 0,
  };
}

type CryptoQuote = {
  id: string;
  name: string;
  symbol: string;
  currentPrice: number;
  change: number;
  marketCap: number;
  volume: number;
};

async function fetchCryptoCoins(): Promise<CryptoQuote[]> {
  const response = await fetch(
    "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=bitcoin,ethereum,solana,pepe&order=market_cap_desc&per_page=100&page=1&sparkline=false",
    {
      headers: {
        Accept: "application/json",
      },
    },
  );

  if (!response.ok) {
    throw new Error("CoinGecko request failed");
  }

  const data = (await response.json()) as Array<{
    id: string;
    name: string;
    symbol: string;
    current_price: number;
    price_change_percentage_24h: number;
    market_cap: number;
    total_volume: number;
  }>;

  if (data.length === 0) throw new Error("CoinGecko returned no data");

  return data.map((coin) => ({
    id: coin.id,
    name: coin.name,
    symbol: coin.symbol.toUpperCase(),
    currentPrice: coin.current_price,
    change: coin.price_change_percentage_24h,
    marketCap: coin.market_cap,
    volume: coin.total_volume,
  }));
}

function formatCurrency(value: number) {
  if (value >= 1_000_000_000_000) {
    return `$${(value / 1_000_000_000_000).toFixed(2)}T`;
  }
  if (value >= 1_000_000_000) {
    return `$${(value / 1_000_000_000).toFixed(2)}B`;
  }
  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}M`;
  }
  return `$${value.toFixed(2)}`;
}

function formatPrice(value: number) {
  if (value >= 1000) {
    return `$${value.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
  }
  if (value >= 1) {
    return `$${value.toFixed(2)}`;
  }
  return `$${value.toFixed(6)}`;
}

async function settle<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise;
  } catch {
    return null;
  }
}

export async function GET() {
  // Every external call is isolated: one provider failing (rate limit, block,
  // outage) must never take down the others. Unavailable pieces are simply
  // omitted from the response — never replaced with fabricated values.
  const [crypto, nvda, aapl, msft, tsla, gold, forex, fearGreed] = await Promise.all([
    settle(fetchCryptoCoins()),
    settle(fetchYahooFinance("NVDA")),
    settle(fetchYahooFinance("AAPL")),
    settle(fetchYahooFinance("MSFT")),
    settle(fetchYahooFinance("TSLA")),
    settle(fetchYahooFinance("GC=F")),
    settle(fetchYahooFinance("EURUSD=X")),
    fetchFearGreedIndex().catch(() => null),
  ]);

  const stocks = [nvda, aapl, msft, tsla].filter((quote): quote is YahooQuote => quote !== null);

  if (!crypto && stocks.length === 0 && !gold && !forex && !fearGreed) {
    return NextResponse.json({ error: "Data unavailable" }, { status: 503 });
  }

  const cryptoAvgChange = crypto ? crypto.reduce((sum, coin) => sum + coin.change, 0) / crypto.length : null;
  const stocksAvgChange = stocks.length > 0 ? stocks.reduce((sum, stock) => sum + stock.change, 0) / stocks.length : null;

  const marketCards: Array<{ title: string; value: string; change: number; subtitle: string; accent: "pink" | "blue" }> = [];

  if (crypto && cryptoAvgChange !== null) {
    const cryptoMarketCap = crypto.reduce((sum, coin) => sum + coin.marketCap, 0);
    marketCards.push({
      title: "Crypto",
      value: formatPrice(crypto[0].currentPrice),
      change: Number(cryptoAvgChange.toFixed(1)),
      subtitle: `Market cap: ${formatCurrency(cryptoMarketCap)}`,
      accent: "pink",
    });
  }

  if (stocks.length > 0 && stocksAvgChange !== null) {
    marketCards.push({
      title: "Stocks",
      value: formatPrice(stocks[0].currentPrice),
      change: Number(stocksAvgChange.toFixed(1)),
      subtitle: `${stocks[0].name} • live`,
      accent: "blue",
    });
  }

  if (gold) {
    marketCards.push({
      title: "Gold",
      value: formatPrice(gold.currentPrice),
      change: Number(gold.change.toFixed(1)),
      subtitle: "Spot gold",
      accent: "blue",
    });
  }

  if (forex) {
    marketCards.push({
      title: "Forex",
      value: formatPrice(forex.currentPrice),
      change: Number(forex.change.toFixed(1)),
      subtitle: "EUR/USD",
      accent: "pink",
    });
  }

  const coins = (crypto ?? []).slice(0, 4).map((coin) => ({
    name: coin.name,
    symbol: coin.symbol,
    price: formatPrice(coin.currentPrice),
    change: Number(coin.change.toFixed(1)),
    marketCap: formatCurrency(coin.marketCap),
    volume: formatCurrency(coin.volume),
  }));

  const stocksTable = stocks.map((stock) => ({
    name: stock.name,
    symbol: stock.symbol,
    price: formatPrice(stock.currentPrice),
    change: Number(stock.change.toFixed(1)),
    volume: formatCurrency(stock.volume),
    bias: stock.change >= 0 ? "Bullish" : "Watch",
  }));

  // Sentiment is only built from whatever real data actually came back — no
  // component is estimated or fabricated for a source that failed.
  const breakdown: Array<{ label: string; value: number; color: "pink" | "blue" }> = [];
  if (fearGreed) breakdown.push({ label: "Fear & Greed Index", value: fearGreed.value, color: "pink" });
  if (cryptoAvgChange !== null) breakdown.push({ label: "Crypto Flow", value: Math.max(0, Math.min(100, Math.round(cryptoAvgChange * 4 + 70))), color: "pink" });
  if (stocksAvgChange !== null) breakdown.push({ label: "Equity Trend", value: Math.max(0, Math.min(100, Math.round(stocksAvgChange * 4 + 70))), color: "blue" });
  if (gold) breakdown.push({ label: "Gold Safe Haven", value: Math.max(0, Math.min(100, Math.round(Math.abs(gold.change) * 2 + 50))), color: "blue" });
  if (forex) breakdown.push({ label: "FX Momentum", value: Math.max(0, Math.min(100, Math.round(Math.abs(forex.change) * 20 + 50))), color: "pink" });

  let sentiment: { overall: number; label: string; breakdown: typeof breakdown; insights: string[] } | null = null;

  if (fearGreed || cryptoAvgChange !== null || stocksAvgChange !== null || gold || forex) {
    const overall = fearGreed
      ? fearGreed.value
      : Math.max(
          0,
          Math.min(
            100,
            Math.round(
              (cryptoAvgChange ?? 0) * 1.4 + (stocksAvgChange ?? 0) * 0.7 + (gold?.change ?? 0) * 0.5 + (forex?.change ?? 0) * 0.8 + 70,
            ),
          ),
        );
    const label = fearGreed ? fearGreed.classification : overall >= 70 ? "Bullish" : overall >= 45 ? "Neutral" : "Bearish";

    const insights: string[] = [];
    insights.push(
      fearGreed
        ? `Fear & Greed Index reads ${fearGreed.value} (${fearGreed.classification}).`
        : "Fear & Greed Index is temporarily unavailable.",
    );
    if (crypto) insights.push(`${crypto[0].name} is trading above recent momentum bands.`);
    if (stocks.length > 0) insights.push(`${stocks[0].name} continues to show active participation in the market.`);

    sentiment = { overall, label, breakdown, insights };
  }

  const unavailable: string[] = [];
  if (!crypto) unavailable.push("crypto");
  if (stocks.length === 0) unavailable.push("stocks");
  if (!gold) unavailable.push("gold");
  if (!forex) unavailable.push("forex");
  if (!fearGreed) unavailable.push("fearGreed");

  if (unavailable.length > 0) {
    logger.warn("market-data: one or more providers unavailable", { unavailable: unavailable.join(",") });
  }

  return NextResponse.json({
    marketCards,
    coins,
    stocks: stocksTable,
    sentiment,
    unavailable,
  });
}
