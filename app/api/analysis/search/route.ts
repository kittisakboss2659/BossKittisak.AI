import { NextResponse } from "next/server";

const masterList = [
  { symbol: "BTC", name: "Bitcoin", category: "Crypto" },
  { symbol: "ETH", name: "Ethereum", category: "Crypto" },
  { symbol: "SOL", name: "Solana", category: "Crypto" },
  { symbol: "PEPE", name: "Pepe", category: "Meme Coin" },
  { symbol: "BONK", name: "Bonk", category: "Meme Coin" },
  { symbol: "NVDA", name: "NVIDIA", category: "US Stock" },
  { symbol: "AAPL", name: "Apple", category: "US Stock" },
  { symbol: "TSLA", name: "Tesla", category: "US Stock" },
  { symbol: "PTT", name: "PTT Public Company", category: "Thai Stock" },
  { symbol: "005930", name: "Samsung Electronics", category: "Korea Stock" },
  { symbol: "XAUUSD", name: "Gold", category: "Gold" },
  { symbol: "EURUSD", name: "EUR/USD", category: "Forex" },
];

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const query = (searchParams.get("q") || "").trim().toLowerCase();

    if (!query) return NextResponse.json(masterList.slice(0, 10));

    const results = masterList.filter((item) => {
      const s = item.symbol.toLowerCase();
      const n = item.name.toLowerCase();
      return s.includes(query) || n.includes(query);
    });

    return NextResponse.json(results);
  } catch {
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
