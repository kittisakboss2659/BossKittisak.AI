"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "@/components/i18n/translation-provider";
import { PageToolbar } from "@/components/navigation/page-toolbar";
import { Tabs } from "./tabs";
import { PickCard } from "./pick-card";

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
  liquidity?: string;
  holderGrowth?: string;
  smartMoney?: string;
  walletGrowth?: string;
  rugRisk?: string;
  socialSentiment?: string;
  pe?: number | null;
  eps?: number | null;
  revenueGrowth?: string | null;
  earningsDate?: string | null;
  analystRating?: string | null;
  relativeStrength?: string | null;
  volumeSurge?: string | null;
  breakout?: string | null;
  rsi?: number | null;
  macd?: string | null;
};

export function AiPicksPage() {
  const { t } = useTranslation();
  const router = useRouter();

  const categories: { key: Category; label: string }[] = [
    { key: "crypto", label: "🪙 " + t("aiPicks.tabs.crypto") },
    { key: "meme", label: "🐸 " + t("aiPicks.tabs.meme") },
    { key: "stocks", label: "📈 " + t("aiPicks.tabs.stocks") },
    { key: "momentum", label: "🚀 " + t("aiPicks.tabs.momentum") },
    { key: "dividend", label: "💰 " + t("aiPicks.tabs.dividend") },
  ];

  const periods = ["1d", "7d", "30d", "90d"];
  const [period, setPeriod] = useState<string>("7d");

  const [active, setActive] = useState<Category>("crypto");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picks, setPicks] = useState<Record<Category, Pick[]>>({
    crypto: [],
    meme: [],
    stocks: [],
    momentum: [],
    dividend: [],
  } as Record<Category, Pick[]>);

  const fetchData = useCallback(async (category: Category, selectedPeriod: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/ai-picks?category=${category}&period=${selectedPeriod}`);
      if (!res.ok) throw new Error("Failed to load");
      const payload = (await res.json()) as { picks: Pick[] };
      setPicks((prev) => ({ ...prev, [category]: payload.picks }));
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "Error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchData(active, period);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [active, fetchData, period]);

  function viewAnalysis(symbol: string) {
    router.push(`/asset/${encodeURIComponent(symbol)}`);
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <PageToolbar items={[{ label: t("nav.dashboard"), href: "/dashboard" }, { label: t("aiPicks.title"), href: "/ai-picks" }]} />
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-slate-900">{t("aiPicks.title")}</h1>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-slate-900/[0.03] p-1">
              {periods.map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1 text-sm rounded-full font-medium ${period === p ? "bg-gradient-to-r from-neon-pink to-neon-blue text-white" : "text-slate-500 hover:text-slate-900"}`}
                >
                  {p === "1d" ? t("aiPicks.period.today") : p === "7d" ? t("aiPicks.period.7d") : p === "30d" ? t("aiPicks.period.30d") : t("aiPicks.period.90d")}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6">
          <Tabs items={categories} activeKey={active} onChange={(k) => setActive(k)} />
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {loading && (
            <div className="col-span-full text-center text-slate-500">{t("aiPicks.loading")}</div>
          )}

          {error && <div className="col-span-full text-center text-rose-400">{error}</div>}

          {!loading && !error && picks[active].length === 0 && (
            <div className="col-span-full text-center text-slate-500">{t("aiPicks.noData")}</div>
          )}

          {!loading && !error && picks[active].map((p) => (
            <PickCard key={p.symbol} pick={p} onView={() => viewAnalysis(p.symbol)} category={active} />
          ))}
        </div>
      </div>
    </div>
  );
}
