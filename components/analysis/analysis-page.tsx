"use client";

import { useState, useEffect } from "react";
import { useTranslation } from "@/components/i18n/translation-provider";
import { PageToolbar } from "@/components/navigation/page-toolbar";
import { AssetHeader } from "@/components/asset-analysis/asset-header";
import { ScoreCard } from "@/components/asset-analysis/score-card";
import { SummaryCard } from "@/components/asset-analysis/summary-card";
import { SupportResistanceCard } from "@/components/asset-analysis/support-resistance-card";
import { IndicatorsGrid } from "@/components/asset-analysis/indicators-grid";
import { NewsList } from "@/components/asset-analysis/news-list";
import { RelatedAssetsList } from "@/components/asset-analysis/related-assets-list";
import { RiskMeterCard } from "@/components/asset-analysis/risk-meter-card";
import type { AssetAnalysisData } from "@/lib/asset-analysis";

type SearchItem = { symbol: string; name: string; category: string };

export function AnalysisPage() {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SearchItem[]>([]);
  const [selected, setSelected] = useState<SearchItem | null>(null);
  const [analysis, setAnalysis] = useState<AssetAnalysisData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    if (!query) {
      return () => controller.abort();
    }

    const id = setTimeout(async () => {
      try {
        const res = await fetch(`/api/analysis/search?q=${encodeURIComponent(query)}`, { signal: controller.signal });
        if (!res.ok) throw new Error("Search failed");
        const data = (await res.json()) as SearchItem[];
        setSuggestions(data);
      } catch {
        // ignore
        setSuggestions([]);
      }
    }, 250);

    return () => {
      clearTimeout(id);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    if (!selected) return;
    let active = true;

    (async () => {
      try {
        const res = await fetch(`/api/asset-analysis?symbol=${encodeURIComponent(selected.symbol)}`);
        if (!res.ok) throw new Error("Failed to fetch analysis");
        const data = (await res.json()) as AssetAnalysisData;
        if (!active) return;
        setAnalysis(data);
      } catch (error: unknown) {
        setError(error instanceof Error ? error.message : "Error fetching analysis");
      } finally {
        setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [selected]);

  function onPick(item: SearchItem) {
    setLoading(true);
    setError(null);
    setAnalysis(null);
    setSelected(item);
    setQuery(item.symbol);
    setSuggestions([]);
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="pointer-events-none fixed inset-0 grid-bg opacity-50" />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <PageToolbar items={[{ label: t("nav.dashboard"), href: "/dashboard" }, { label: t("analysis.title"), href: "/analysis" }]} />
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-slate-900">{t("analysis.title")}</h1>
          <p className="mt-2 text-sm text-slate-500">{t("analysis.searchPlaceholder")}</p>
        </div>

        <div className="mb-6">
          <div className="relative max-w-xl">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("analysis.searchPlaceholder")}
              className="w-full rounded-2xl border border-slate-900/[0.08] bg-slate-900/[0.02] px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-500"
              data-search-input
            />

            {query && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 z-40 mt-2 rounded-xl bg-slate-900/40 backdrop-blur p-2">
                {suggestions.map((s) => (
                  <button key={s.symbol} onClick={() => onPick(s)} className="w-full text-left rounded-md px-3 py-2 text-sm text-slate-800 hover:bg-slate-900/[0.04]">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-slate-900">{s.symbol}</div>
                        <div className="text-xs text-slate-500">{s.name}</div>
                      </div>
                      <div className="text-xs text-slate-500">{s.category}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {loading && <div className="text-slate-500">{t("analysis.loading")}</div>}
        {error && <div className="text-rose-400">{error}</div>}

        {analysis ? (
          <div className="space-y-6">
            <AssetHeader name={analysis.name} symbol={analysis.symbol} category={analysis.category} aiScore={analysis.aiScore} />

            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <div className="grid gap-6 lg:grid-cols-3">
                  <ScoreCard title={t("analysis.aiScore")} score={analysis.aiScore} label={t("asset.aiScoreLabel")} />
                  <div className="glass-card p-6">
                    <p className="text-sm text-slate-500">{t("analysis.aiConfidence")}</p>
                    <p className="mt-2 text-2xl font-bold text-slate-900">{analysis.confidence}%</p>
                    <p className="mt-2 text-sm text-slate-500">{t("analysis.recommendation")}: <span className="font-semibold text-slate-900">{analysis.change > 2 ? t("analysis.recommendations.strongBuy") : analysis.change > 0 ? t("analysis.recommendations.buy") : analysis.change > -2 ? t("analysis.recommendations.hold") : analysis.change > -5 ? t("analysis.recommendations.reduce") : t("analysis.recommendations.sell")}</span></p>
                  </div>
                  <div className="glass-card p-6">
                    <p className="text-sm text-slate-500">{t("analysis.marketSentiment")}</p>
                    <p className="mt-2 text-2xl font-bold text-slate-900">{analysis.change > 0 ? "Bullish" : analysis.change < 0 ? "Bearish" : "Neutral"}</p>
                  </div>
                </div>

                <SummaryCard title={t("analysis.why")} summary={analysis.aiSummary} strengths={analysis.strengths} risksList={analysis.risksList} />

                <div className="grid gap-6 lg:grid-cols-2">
                  <SupportResistanceCard supports={analysis.supports} resistances={analysis.resistances} />
                  <div className="glass-card p-6">
                    <h3 className="text-lg font-semibold text-slate-900">{t("analysis.technical")}</h3>
                    <div className="mt-4">
                      <IndicatorsGrid indicators={analysis.indicators} />
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="mb-3 text-lg font-semibold text-slate-900">{t("analysis.newsSummary")}</h3>
                  <NewsList items={analysis.news ?? []} />
                </div>
              </div>

              <aside className="space-y-6">
                <RiskMeterCard risk={analysis.risk} label={analysis.riskLabel} />

                <RelatedAssetsList assets={analysis.relatedAssets ?? []} />

                <div className="glass-card p-6">
                  <button className="w-full rounded-2xl bg-gradient-to-r from-neon-pink to-neon-blue px-4 py-3 text-sm font-semibold text-white">{t("analysis.addToPortfolio")}</button>
                </div>

                <p className="text-xs leading-5 text-slate-500">
                  Boss Score™ v{analysis.methodologyVersion} · {analysis.dataQuality === "full" ? "Full" : "Partial"} data · computed {new Date(analysis.computedAt).toLocaleString("en-US")}
                  <br />
                  {analysis.disclosure}
                </p>
              </aside>
            </div>
          </div>
        ) : (
          <div className="text-slate-500">{t("analysis.noData")}</div>
        )}
      </div>
    </div>
  );
}
