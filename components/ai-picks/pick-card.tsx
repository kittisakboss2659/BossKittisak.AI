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
            <div className="rounded-full bg-white/5 px-3 py-1 text-sm font-semibold text-zinc-200">#{pick.rank}</div>
            <div>
              <p className="text-sm font-semibold text-white">{pick.name}</p>
              <p className="text-xs text-zinc-500">{pick.symbol}</p>
            </div>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm text-zinc-400">{t("aiPicks.currentPrice")}</p>
          <p className="mt-1 text-lg font-semibold text-white">{pick.price}</p>
          <p className={`mt-1 text-sm ${pick.change24h >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{pick.change24h.toFixed(2)}%</p>
        </div>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <div>
          <p className="text-xs text-zinc-400">{t("aiPicks.aiScore")}</p>
          <p className="text-sm font-semibold text-white">{pick.aiScore}</p>
        </div>
        <div>
          <p className="text-xs text-zinc-400">{t("aiPicks.confidence")}</p>
          <p className="text-sm font-semibold text-white">{pick.confidence}%</p>
        </div>
        <div>
          <p className="text-xs text-zinc-400">{t("aiPicks.risk")}</p>
          <p className="text-sm font-semibold text-white">{t(`aiPicks.riskLevels.${pick.risk.toLowerCase()}`)}</p>
        </div>
        <div>
          <p className="text-xs text-zinc-400">{t("aiPicks.marketCap")}</p>
          <p className="text-sm font-semibold text-white">{pick.marketCap ?? "—"}</p>
        </div>
      </div>

      {/* category-specific extras */}
      {category === "meme" && (
        <div className="mt-4 grid gap-2">
          <div className="text-xs text-zinc-400">{t("aiPicks.meme.liquidity")}: <span className="text-sm text-white">{pick.liquidity ?? "—"}</span></div>
          <div className="text-xs text-zinc-400">{t("aiPicks.meme.holderGrowth")}: <span className="text-sm text-white">{pick.holderGrowth ?? "—"}</span></div>
          <div className="text-xs text-zinc-400">{t("aiPicks.meme.smartMoney")}: <span className="text-sm text-white">{pick.smartMoney ?? "—"}</span></div>
          <div className="text-xs text-zinc-400">{t("aiPicks.meme.walletGrowth")}: <span className="text-sm text-white">{pick.walletGrowth ?? "—"}</span></div>
          <div className="text-xs text-zinc-400">{t("aiPicks.meme.rugRisk")}: <span className="text-sm text-white">{pick.rugRisk ?? "—"}</span></div>
          <div className="text-xs text-zinc-400">{t("aiPicks.meme.socialSentiment")}: <span className="text-sm text-white">{pick.socialSentiment ?? "—"}</span></div>
        </div>
      )}

      {category === "stocks" && (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <div>
            <p className="text-xs text-zinc-400">{t("aiPicks.momentum.peLabel")}</p>
            <p className="text-sm font-semibold text-white">{pick.pe ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-400">{t("aiPicks.momentum.epsLabel")}</p>
            <p className="text-sm font-semibold text-white">{pick.eps ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-400">{t("aiPicks.stocks.revenueGrowth")}</p>
            <p className="text-sm font-semibold text-white">{pick.revenueGrowth ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-400">{t("aiPicks.stocks.earningsDate")}</p>
            <p className="text-sm font-semibold text-white">{pick.earningsDate ?? "—"}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs text-zinc-400">{t("aiPicks.stocks.analystRating")}</p>
            <p className="text-sm font-semibold text-white">{pick.analystRating ?? "—"}</p>
          </div>
        </div>
      )}

      {category === "momentum" && (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <div>
            <p className="text-xs text-zinc-400">{t("aiPicks.momentum.relativeStrength")}</p>
            <p className="text-sm font-semibold text-white">{pick.relativeStrength ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-400">{t("aiPicks.momentum.volumeSurge")}</p>
            <p className="text-sm font-semibold text-white">{pick.volumeSurge ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-400">{t("aiPicks.momentum.breakout")}</p>
            <p className="text-sm font-semibold text-white">{pick.breakout ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-400">RSI</p>
            <p className="text-sm font-semibold text-white">{pick.rsi ?? "—"}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs text-zinc-400">MACD</p>
            <p className="text-sm font-semibold text-white">{pick.macd ?? "—"}</p>
          </div>
        </div>
      )}

      <div className="mt-4 border-t border-white/5 pt-3">
        <p className="text-sm font-medium text-white">{t("aiPicks.reason")}</p>
        <ul className="mt-2 list-inside list-disc text-sm text-zinc-400">
          {pick.reason.map((r, idx) => (
            <li key={idx}>{r}</li>
          ))}
        </ul>

        <div className="mt-4 flex items-center justify-between">
          <button onClick={onView} className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-neon-pink to-neon-blue px-4 py-2 text-sm font-semibold text-white">
            {t("aiPicks.viewAnalysis")}
            <ArrowRight className="h-4 w-4" />
          </button>
          <div className="text-sm text-zinc-400">{t("aiPicks.volume")}: {pick.volume ?? "—"}</div>
        </div>
      </div>
    </div>
  );
}
