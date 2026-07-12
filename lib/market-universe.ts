export type UniverseAsset = {
  symbol: string;
  name: string;
  category: string;
  provider: "coingecko" | "yahoo";
  providerId: string;
};

export const CRYPTO: UniverseAsset[] = [
  { symbol: "BTC", name: "Bitcoin", category: "Crypto", provider: "coingecko", providerId: "bitcoin" },
  { symbol: "ETH", name: "Ethereum", category: "Crypto", provider: "coingecko", providerId: "ethereum" },
  { symbol: "SOL", name: "Solana", category: "Crypto", provider: "coingecko", providerId: "solana" },
];

export const MEME: UniverseAsset[] = [
  { symbol: "PEPE", name: "Pepe", category: "Meme Coins", provider: "coingecko", providerId: "pepe" },
  { symbol: "DOGE", name: "Dogecoin", category: "Meme Coins", provider: "coingecko", providerId: "dogecoin" },
  { symbol: "BONK", name: "Bonk", category: "Meme Coins", provider: "coingecko", providerId: "bonk" },
];

export const US_STOCKS: UniverseAsset[] = [
  { symbol: "NVDA", name: "NVIDIA", category: "US Stocks", provider: "yahoo", providerId: "NVDA" },
  { symbol: "AAPL", name: "Apple", category: "US Stocks", provider: "yahoo", providerId: "AAPL" },
  { symbol: "TSLA", name: "Tesla", category: "US Stocks", provider: "yahoo", providerId: "TSLA" },
  { symbol: "AMD", name: "AMD", category: "US Stocks", provider: "yahoo", providerId: "AMD" },
  { symbol: "MSFT", name: "Microsoft", category: "US Stocks", provider: "yahoo", providerId: "MSFT" },
];

export const THAI_STOCKS: UniverseAsset[] = [
  { symbol: "PTT", name: "PTT Public Company", category: "Thai Stocks", provider: "yahoo", providerId: "PTT.BK" },
  { symbol: "AOT", name: "Airports of Thailand", category: "Thai Stocks", provider: "yahoo", providerId: "AOT.BK" },
];

export const KOREA_STOCKS: UniverseAsset[] = [
  { symbol: "005930", name: "Samsung Electronics", category: "Korea Stocks", provider: "yahoo", providerId: "005930.KS" },
];

export const ETFS: UniverseAsset[] = [
  { symbol: "SPY", name: "SPDR S&P 500 ETF Trust", category: "ETFs", provider: "yahoo", providerId: "SPY" },
  { symbol: "QQQ", name: "Invesco QQQ Trust", category: "ETFs", provider: "yahoo", providerId: "QQQ" },
];

export const GOLD: UniverseAsset[] = [
  { symbol: "XAUUSD", name: "Gold", category: "Gold", provider: "yahoo", providerId: "GC=F" },
];

export const FOREX: UniverseAsset[] = [
  { symbol: "EURUSD", name: "EUR/USD", category: "Forex", provider: "yahoo", providerId: "EURUSD=X" },
  { symbol: "USDTHB", name: "USD/THB", category: "Forex", provider: "yahoo", providerId: "USDTHB=X" },
];

export const DIVIDEND_STOCKS: UniverseAsset[] = [
  { symbol: "KO", name: "Coca-Cola", category: "Dividend Stocks", provider: "yahoo", providerId: "KO" },
  { symbol: "T", name: "AT&T", category: "Dividend Stocks", provider: "yahoo", providerId: "T" },
  { symbol: "PG", name: "Procter & Gamble", category: "Dividend Stocks", provider: "yahoo", providerId: "PG" },
];

export const ALL_ASSETS: UniverseAsset[] = [
  ...CRYPTO,
  ...MEME,
  ...US_STOCKS,
  ...THAI_STOCKS,
  ...KOREA_STOCKS,
  ...ETFS,
  ...GOLD,
  ...FOREX,
];

export function universeForMarketsTab(tab: string): UniverseAsset[] {
  switch (tab) {
    case "crypto":
      return CRYPTO;
    case "meme":
      return MEME;
    case "us":
      return US_STOCKS;
    case "thai":
      return THAI_STOCKS;
    case "korea":
      return KOREA_STOCKS;
    case "etfs":
      return ETFS;
    case "gold":
      return GOLD;
    case "forex":
      return FOREX;
    default:
      return ALL_ASSETS;
  }
}

export function universeForScannerType(type: string): UniverseAsset[] {
  switch (type) {
    case "crypto":
      return CRYPTO;
    case "meme":
      return MEME;
    case "us":
      return US_STOCKS;
    case "thai":
      return THAI_STOCKS;
    case "korea":
      return KOREA_STOCKS;
    case "etf":
      return ETFS;
    case "gold":
      return GOLD;
    case "forex":
      return FOREX;
    default:
      return ALL_ASSETS;
  }
}
