"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "@/components/i18n/translation-provider";
import { PageToolbar } from "@/components/navigation/page-toolbar";
import { PickCard } from "./pick-card";

type Pick = {
  rank: number;
  symbol: string;
  name: string;
  category: string;
  aiScore: number;
  confidence: number;
  risk: "Low" | "Moderate" | "High";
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

export function ScannerPage() {
  const { t } = useTranslation();
  const [type, setType] = useState<string>("all");
  const [period, setPeriod] = useState<string>("7d");
  const [sort, setSort] = useState<string>("highestAi");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [picks, setPicks] = useState<Pick[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/scanner?type=${encodeURIComponent(type)}&period=${encodeURIComponent(period)}&sort=${encodeURIComponent(sort)}`);
        if (!res.ok) throw new Error("Failed to load scanner");
        const data = (await res.json()) as { picks?: Pick[] };
        if (!active) return;
        setPicks(data.picks || []);
      } catch (error: unknown) {
        setError(error instanceof Error ? error.message : "Error");
      } finally {
        setLoading(false);
      }
    })();

    return () => { active = false; };
  }, [type, period, sort]);

  async function addWatch(symbol: string) {
    const pick = picks.find((item) => item.symbol === symbol);
    if (!pick) return;
    const response = await fetch("/api/watchlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: pick.name, symbol: pick.symbol, assetType: pick.category, lastPriceText: pick.price }),
    });
    if (response.status === 401) {
      window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    if (!response.ok) setError(t("portfolio.saveError"));
  }

  const assetTypes = [
    { key: "all", label: t("scanner.assetTypes.all") },
    { key: "crypto", label: t("scanner.assetTypes.crypto") },
    { key: "meme", label: t("scanner.assetTypes.meme") },
    { key: "us", label: t("scanner.assetTypes.usStocks") },
    { key: "thai", label: t("scanner.assetTypes.thaiStocks") },
    { key: "korea", label: t("scanner.assetTypes.koreaStocks") },
    { key: "etf", label: t("scanner.assetTypes.etfs") },
    { key: "gold", label: t("scanner.assetTypes.gold") },
    { key: "forex", label: t("scanner.assetTypes.forex") },
  ];

  const periods = ["today", "7d", "30d", "90d"];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="pointer-events-none fixed inset-0 grid-bg opacity-50" />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <PageToolbar items={[{ label: t("nav.dashboard"), href: "/dashboard" }, { label: t("scanner.title"), href: "/scanner" }]} />
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">{t("scanner.title")}</h1>
            <p className="mt-1 text-sm text-zinc-400">{t("scanner.loading")}</p>
          </div>

          <div className="flex items-center gap-3">
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-2xl border border-white/10 bg-white/3 px-3 py-2 text-sm text-white">
              <option value="highestAi">{t("scanner.sort.highestAi")}</option>
              <option value="highestMomentum">{t("scanner.sort.highestMomentum")}</option>
              <option value="lowestRisk">{t("scanner.sort.lowestRisk")}</option>
              <option value="highestVolume">{t("scanner.sort.highestVolume")}</option>
              <option value="mostTrending">{t("scanner.sort.mostTrending")}</option>
            </select>
          </div>
        </div>

        <div className="mb-4">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("scanner.title")}>
            {assetTypes.map((a) => (
              <button key={a.key} onClick={() => setType(a.key)} role="tab" aria-selected={type === a.key} className={`rounded-full px-3 py-2 text-sm ${type === a.key ? "bg-gradient-to-r from-neon-pink to-neon-blue text-white" : "bg-white/3 text-zinc-300"}`}>
                {a.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-6">
          <div className="flex gap-2" role="tablist" aria-label={t("scanner.periods.today")}>
            {periods.map((p) => (
              <button key={p} onClick={() => setPeriod(p)} role="tab" aria-selected={period === p} className={`rounded-full px-3 py-2 text-sm ${period === p ? "bg-gradient-to-r from-neon-pink to-neon-blue text-white" : "bg-white/3 text-zinc-300"}`}>
                {p === "today" ? t("scanner.periods.today") : p === "7d" ? t("scanner.periods.7d") : p === "30d" ? t("scanner.periods.30d") : t("scanner.periods.90d")}
              </button>
            ))}
          </div>
        </div>

        {loading && <div className="text-zinc-400">{t("scanner.loading")}</div>}
        {error && <div className="text-rose-400">{error}</div>}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {!loading && picks.length === 0 && <div className="text-zinc-500">{t("scanner.noData")}</div>}
          {picks.map((p) => (
            <PickCard key={p.symbol} pick={p} onWatch={addWatch} />
          ))}
        </div>
      </div>
    </div>
  );
}
