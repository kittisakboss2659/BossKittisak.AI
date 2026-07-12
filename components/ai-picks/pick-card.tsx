"use client";

import React from "react";
import { ArrowRight } from "lucide-react";
import type { Pick } from "./types";
import { useTranslation } from "@/components/i18n/translation-provider";

export function PickCard({ pick, onView, category }: { pick: Pick; onView: () => void; category: string }) {
  const { t } = useTranslation();

  return (
    <div className="glass-card p-5">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-slate-900/[0.03] px-3 py-1 text-sm font-semibold text-slate-800">#{pick.rank}</div>
            <div>
              <p className="text-sm font-semibold text-slate-900">{pick.name}</p>
              <p className="text-xs text-slate-500">{pick.symbol}</p>
            </div>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm text-slate-500">{t("aiPicks.currentPrice")}</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">{pick.price}</p>
          <p className={`mt-1 text-sm ${pick.change24h >= 0 ? "text-emerald-600" : "text-rose-400"}`}>{pick.change24h.toFixed(2)}%</p>
        </div>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <div>
          <p className="text-xs text-slate-500">{t("aiPicks.aiScore")}</p>
          <p className="text-sm font-semibold text-slate-900">{pick.aiScore}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">{t("aiPicks.confidence")}</p>
          <p className="text-sm font-semibold text-slate-900">{pick.confidence}%</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">{t("aiPicks.risk")}</p>
          <p className="text-sm font-semibold text-slate-900">{t(`aiPicks.riskLevels.${pick.risk.toLowerCase()}`)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">{t("aiPicks.marketCap")}</p>
          <p className="text-sm font-semibold text-slate-900">{pick.marketCap ?? "—"}</p>
        </div>
      </div>

      {/* category-specific extras */}
      {category === "meme" && (
        <div className="mt-4 grid gap-2">
          <div className="text-xs text-slate-500">{t("aiPicks.meme.liquidity")}: <span className="text-sm text-slate-900">{pick.liquidity ?? "—"}</span></div>
          <div className="text-xs text-slate-500">{t("aiPicks.meme.holderGrowth")}: <span className="text-sm text-slate-900">{pick.holderGrowth ?? "—"}</span></div>
          <div className="text-xs text-slate-500">{t("aiPicks.meme.smartMoney")}: <span className="text-sm text-slate-900">{pick.smartMoney ?? "—"}</span></div>
          <div className="text-xs text-slate-500">{t("aiPicks.meme.walletGrowth")}: <span className="text-sm text-slate-900">{pick.walletGrowth ?? "—"}</span></div>
          <div className="text-xs text-slate-500">{t("aiPicks.meme.rugRisk")}: <span className="text-sm text-slate-900">{pick.rugRisk ?? "—"}</span></div>
          <div className="text-xs text-slate-500">{t("aiPicks.meme.socialSentiment")}: <span className="text-sm text-slate-900">{pick.socialSentiment ?? "—"}</span></div>
        </div>
      )}

      {category === "stocks" && (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <div>
            <p className="text-xs text-slate-500">{t("aiPicks.momentum.peLabel")}</p>
            <p className="text-sm font-semibold text-slate-900">{pick.pe ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t("aiPicks.momentum.epsLabel")}</p>
            <p className="text-sm font-semibold text-slate-900">{pick.eps ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t("aiPicks.stocks.revenueGrowth")}</p>
            <p className="text-sm font-semibold text-slate-900">{pick.revenueGrowth ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t("aiPicks.stocks.earningsDate")}</p>
            <p className="text-sm font-semibold text-slate-900">{pick.earningsDate ?? "—"}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs text-slate-500">{t("aiPicks.stocks.analystRating")}</p>
            <p className="text-sm font-semibold text-slate-900">{pick.analystRating ?? "—"}</p>
          </div>
        </div>
      )}

      {category === "momentum" && (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <div>
            <p className="text-xs text-slate-500">{t("aiPicks.momentum.relativeStrength")}</p>
            <p className="text-sm font-semibold text-slate-900">{pick.relativeStrength ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t("aiPicks.momentum.volumeSurge")}</p>
            <p className="text-sm font-semibold text-slate-900">{pick.volumeSurge ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t("aiPicks.momentum.breakout")}</p>
            <p className="text-sm font-semibold text-slate-900">{pick.breakout ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">RSI</p>
            <p className="text-sm font-semibold text-slate-900">{pick.rsi ?? "—"}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs text-slate-500">MACD</p>
            <p className="text-sm font-semibold text-slate-900">{pick.macd ?? "—"}</p>
          </div>
        </div>
      )}

      <div className="mt-4 border-t border-slate-900/[0.05] pt-3">
        <p className="text-sm font-medium text-slate-900">{t("aiPicks.reason")}</p>
        <ul className="mt-2 list-inside list-disc text-sm text-slate-500">
          {pick.reason.map((r, idx) => (
            <li key={idx}>{r}</li>
          ))}
        </ul>

        <div className="mt-4 flex items-center justify-between">
          <button onClick={onView} className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-neon-pink to-neon-blue px-4 py-2 text-sm font-semibold text-white">
            {t("aiPicks.viewAnalysis")}
            <ArrowRight className="h-4 w-4" />
          </button>
          <div className="text-sm text-slate-500">{t("aiPicks.volume")}: {pick.volume ?? "—"}</div>
        </div>
      </div>
    </div>
  );
}
