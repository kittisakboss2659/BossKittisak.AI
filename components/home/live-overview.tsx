"use client";

import { useEffect, useState } from "react";
import { ArrowUp, ArrowDown } from "lucide-react";

type MarketCard = {
  title: string;
  value: string;
  change: number;
};

type CoinRow = {
  name: string;
  symbol: string;
  price: string;
  change: number;
};

type MarketDataResponse = {
  marketCards: MarketCard[];
  coins: CoinRow[];
};

function StatCard({ title, value, change }: { title: string; value: string; change: number }) {
  const positive = change >= 0;

  return (
    <div className="glass-card p-5">
      <p className="text-sm text-slate-500">{title}</p>
      <div className="mt-2 flex items-center gap-4">
        <p className="text-2xl font-bold text-slate-900">{value}</p>
        <div className="flex items-center gap-2">
          <span className={positive ? "text-emerald-600" : "text-red-600"}>
            {positive ? "+" : ""}
            {change}%
          </span>
          <span className={`rounded-full p-1 ${positive ? "bg-emerald-900/20" : "bg-red-900/20"}`}>
            {positive ? <ArrowUp className="h-4 w-4 text-emerald-600" /> : <ArrowDown className="h-4 w-4 text-red-600" />}
          </span>
        </div>
      </div>
    </div>
  );
}

export function LiveOverview() {
  const [data, setData] = useState<MarketDataResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/market-data")
      .then(async (response) => {
        if (!response.ok) throw new Error("Data unavailable");
        return response.json() as Promise<MarketDataResponse>;
      })
      .then((payload) => {
        if (active) setData(payload);
      })
      .catch(() => {
        if (active) setError("Data unavailable");
      });
    return () => {
      active = false;
    };
  }, []);

  const items = data
    ? [
        ...data.marketCards.map((card) => ({ title: card.title, value: card.value, change: card.change })),
        ...data.coins.slice(0, 3).map((coin) => ({ title: coin.name, value: coin.price, change: coin.change })),
      ]
    : [];

  return (
    <section className="py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-neon-blue">Live Market Overview</p>
          <h2 className="text-3xl font-bold sm:text-4xl">Markets Live</h2>
          <p className="mt-2 text-slate-500">Real-time price snapshots across major assets.</p>
        </div>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        {!data && !error ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="glass-card h-24 animate-pulse" />
            ))}
          </div>
        ) : null}

        {data ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {items.map((item, index) => (
              <StatCard key={index} title={item.title} value={item.value} change={item.change} />
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
