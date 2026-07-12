"use client";

import { useEffect, useState } from "react";
import { AiSentimentCard } from "@/components/dashboard/ai-sentiment-card";
import { DataTable } from "@/components/dashboard/data-table";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardTopNav } from "@/components/dashboard/top-nav";
import { MetricCard } from "@/components/dashboard/metric-card";
import { UserSummary } from "@/components/dashboard/user-summary";

type MarketCard = {
  title: string;
  value: string;
  change: number;
  subtitle: string;
  accent: "pink" | "blue";
};

type CoinRow = {
  name: string;
  symbol: string;
  price: string;
  change: number;
  marketCap: string;
  volume: string;
};

type StockRow = {
  name: string;
  symbol: string;
  price: string;
  change: number;
  volume: string;
  bias: string;
};

type SentimentData = {
  overall: number;
  label: string;
  breakdown: Array<{
    label: string;
    value: number;
    color: "pink" | "blue";
  }>;
  insights: string[];
};

type DashboardResponse = {
  marketCards: MarketCard[];
  coins: CoinRow[];
  stocks: StockRow[];
  sentiment: SentimentData | null;
  unavailable: string[];
};

type UserDataResponse = {
  profile: { displayName: string; locale: "en" | "th" };
  watchlistCount: number;
  positionCount: number;
  investedValue: number;
};

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="glass-card h-28 animate-pulse p-5" />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="glass-card h-80 animate-pulse" />
        <div className="glass-card h-80 animate-pulse" />
      </div>
      <div className="glass-card h-72 animate-pulse" />
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [userData, setUserData] = useState<UserDataResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const [response, userResponse] = await Promise.all([
          fetch("/api/market-data"),
          fetch("/api/dashboard/user-data", { cache: "no-store" }),
        ]);
        if (!response.ok || !userResponse.ok) {
          throw new Error("Failed to fetch live market data");
        }

        const payload = (await response.json()) as DashboardResponse & { error?: string };
        const userPayload = (await userResponse.json()) as UserDataResponse;
        if (!active) return;

        if (payload.error) {
          setError(payload.error);
        } else {
          setData(payload);
          setUserData(userPayload);
          setError(null);
        }
      } catch {
        if (active) {
          setError("Unable to load live market data right now.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadData();

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="pointer-events-none fixed inset-0 grid-bg opacity-50" />
      <div className="relative mx-auto flex min-h-screen max-w-7xl flex-col lg:flex-row">
        <DashboardSidebar />
        <div className="flex-1">
          <DashboardTopNav />
          <main className="space-y-6 p-4 pb-10 sm:p-6 lg:p-8">
            {userData ? <UserSummary displayName={userData.profile.displayName} watchlistCount={userData.watchlistCount} positionCount={userData.positionCount} investedValue={userData.investedValue} /> : null}
            <section>
              <div className="mb-4 flex items-end justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.24em] text-neon-blue">Market Pulse</p>
                  <h2 className="mt-1 text-2xl font-semibold text-slate-900">Cross-market overview</h2>
                </div>
                <span className="rounded-full border border-neon-blue/20 bg-neon-blue/10 px-3 py-1 text-sm text-neon-blue">
                  {loading ? "Loading live feed" : "Updated live"}
                </span>
              </div>

              {error ? (
                <div className="mb-6 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600">
                  {error}
                </div>
              ) : null}

              {!error && data && data.unavailable.length > 0 ? (
                <div className="mb-6 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-700">
                  Some data sources are temporarily unavailable ({data.unavailable.join(", ")}). Showing partial live data.
                </div>
              ) : null}

              {loading ? (
                <DashboardSkeleton />
              ) : data ? (
                <>
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    {data.marketCards.map((card) => (
                      <MetricCard key={card.title} {...card} />
                    ))}
                  </div>

                  <div className="mt-6 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
                    <DataTable
                      title="Trending Coins"
                      description="Current market data from CoinGecko"
                      columns={[
                        {
                          header: "Asset",
                          accessor: "name" as const,
                          className: "font-semibold text-slate-900",
                          render: (_value, item) => (
                            <div>
                              <p>{item.name}</p>
                              <p className="text-xs text-slate-500">{item.symbol}</p>
                            </div>
                          ),
                        },
                        {
                          header: "Price",
                          accessor: "price" as const,
                          className: "font-mono text-slate-800",
                        },
                        {
                          header: "24h",
                          accessor: "change" as const,
                          render: (value) => (
                            <span className={Number(value) >= 0 ? "text-emerald-600" : "text-red-600"}>
                              {Number(value) >= 0 ? "+" : ""}
                              {value}%
                            </span>
                          ),
                        },
                        {
                          header: "Market Cap",
                          accessor: "marketCap" as const,
                          className: "text-slate-500",
                        },
                        {
                          header: "Volume",
                          accessor: "volume" as const,
                          className: "text-slate-500",
                        },
                      ]}
                      rows={data.coins}
                    />
                    {data.sentiment ? (
                      <AiSentimentCard data={data.sentiment} />
                    ) : (
                      <div className="glass-card flex items-center justify-center p-6 text-sm text-slate-500">Sentiment data unavailable</div>
                    )}
                  </div>

                  <div className="mt-6">
                    <DataTable
                      title="Trending Stocks"
                      description="Live market data from Yahoo Finance"
                      columns={[
                        {
                          header: "Company",
                          accessor: "name" as const,
                          className: "font-semibold text-slate-900",
                          render: (_value, item) => (
                            <div>
                              <p>{item.name}</p>
                              <p className="text-xs text-slate-500">{item.symbol}</p>
                            </div>
                          ),
                        },
                        {
                          header: "Price",
                          accessor: "price" as const,
                          className: "font-mono text-slate-800",
                        },
                        {
                          header: "Change",
                          accessor: "change" as const,
                          render: (value) => (
                            <span className={Number(value) >= 0 ? "text-emerald-600" : "text-red-600"}>
                              {Number(value) >= 0 ? "+" : ""}
                              {value}%
                            </span>
                          ),
                        },
                        {
                          header: "Volume",
                          accessor: "volume" as const,
                          className: "text-slate-500",
                        },
                        {
                          header: "Bias",
                          accessor: "bias" as const,
                          render: (value) => (
                            <span className="rounded-full bg-neon-blue/10 px-3 py-1 text-xs text-neon-blue">{value}</span>
                          ),
                        },
                      ]}
                      rows={data.stocks}
                    />
                  </div>
                </>
              ) : null}
            </section>
          </main>
        </div>
      </div>
    </div>
  );
}
