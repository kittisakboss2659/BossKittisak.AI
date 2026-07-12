"use client";

import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { AssetHeader } from "@/components/asset-analysis/asset-header";
import { IndicatorsGrid } from "@/components/asset-analysis/indicators-grid";
import { NewsList } from "@/components/asset-analysis/news-list";
import { PriceCard } from "@/components/asset-analysis/price-card";
import { RelatedAssetsList } from "@/components/asset-analysis/related-assets-list";
import { RiskMeterCard } from "@/components/asset-analysis/risk-meter-card";
import { ScoreCard } from "@/components/asset-analysis/score-card";
import { SummaryCard } from "@/components/asset-analysis/summary-card";
import { SupportResistanceCard } from "@/components/asset-analysis/support-resistance-card";
import { TradingViewChart } from "@/components/asset-analysis/tradingview-chart";
import { useTranslation } from "@/components/i18n/translation-provider";
import { PageToolbar } from "@/components/navigation/page-toolbar";
import type { AssetAnalysisData } from "@/lib/asset-analysis";

function AssetPageShell({ data }: { data: AssetAnalysisData }) {
  const { t } = useTranslation();
  const [added, setAdded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function addToWatchlist() {
    setSaving(true);
    setSaveError(null);
    try {
      const response = await fetch("/api/watchlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          symbol: data.symbol,
          assetType: data.category,
          lastPriceText: data.currentPrice,
        }),
      });

      if (response.status === 401) {
        window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? t("asset.addToWatchlistError"));
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    } catch (error: unknown) {
      setSaveError(error instanceof Error ? error.message : t("asset.addToWatchlistError"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="pointer-events-none fixed inset-0 grid-bg opacity-50" />

      <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="space-y-6">
          <PageToolbar
            items={[
              { label: t("nav.dashboard"), href: "/dashboard" },
              { label: t("nav.markets"), href: "/markets" },
              { label: data.name, href: `/asset/${data.symbol}` },
            ]}
          />
          <AssetHeader
            name={data.name}
            symbol={data.symbol}
            category={data.category}
            aiScore={data.aiScore}
          />

          <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
            <PriceCard
              currentPrice={data.currentPrice}
              change={data.change}
              marketCap={data.marketCap}
              volume={data.volume}
              subtitle={t("asset.dataRefreshed")}
            />
            <TradingViewChart symbol={data.symbol} name={data.name} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-4">
            <ScoreCard title={t("asset.aiScore")} score={data.aiScore} label={t("asset.aiScoreLabel")} />
            <SummaryCard
              title={t("asset.aiSummary")}
              summary={data.aiSummary}
              strengths={data.strengths}
              risksList={data.risksList}
              bullCase={data.bullCase}
              bearCase={data.bearCase}
              catalysts={data.catalysts}
              recommendation={data.recommendation}
              aiAvailable={data.aiAvailable}
            />
            <SupportResistanceCard supports={data.supports} resistances={data.resistances} />
            <RiskMeterCard risk={data.risk} label={data.riskLabel} />
          </div>

          <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
            <NewsList items={data.news.slice(0, 5)} sentiment={data.newsSentiment} summary={data.newsSummary} />
            <IndicatorsGrid indicators={data.indicators} />
          </div>

          <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
            <RelatedAssetsList assets={data.relatedAssets} />
            <div className="glass-card flex flex-col justify-between p-6">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">{t("asset.portfolioActionTitle")}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-500">{t("asset.portfolioActionDescription")}</p>
              </div>
              <div className="flex items-center gap-3">
                <button disabled={saving} onClick={addToWatchlist} className="mt-6 inline-flex w-fit items-center gap-2 rounded-2xl bg-gradient-to-r from-neon-pink to-neon-blue px-5 py-3 text-sm font-semibold text-white shadow-neon-pink transition-opacity hover:opacity-90 disabled:opacity-60">
                  {saving ? t("asset.saving") : t("asset.addToWatchlist")}
                  <ArrowRight className="h-4 w-4" />
                </button>
                {added && <div className="text-sm text-emerald-600">{t("asset.added")}</div>}
              </div>
              {saveError ? <p role="alert" className="mt-3 text-sm text-red-600">{saveError}</p> : null}
            </div>
          </div>

          <p className="text-xs leading-5 text-slate-500">
            Boss Score™ v{data.methodologyVersion} · {data.dataQuality === "full" ? "Full" : "Partial"} data · computed {new Date(data.computedAt).toLocaleString("en-US")}
            <br />
            {data.disclosure}
          </p>
        </div>
      </div>
    </div>
  );
}

export function AssetAnalysisPage({ data }: { data: AssetAnalysisData }) {
  return <AssetPageShell data={data} />;
}
