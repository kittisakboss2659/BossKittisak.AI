"use client";

import Link from "next/link";
import { useTranslation } from "@/components/i18n/translation-provider";

type Pick = {
  rank: number;
  symbol: string;
  name: string;
  category: string;
  aiScore: number;
  confidence: number;
  risk: string;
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

export function PickCard({ pick, onWatch }: { pick: Pick; onWatch?: (s: string) => void }) {
  const { t } = useTranslation();

  return (
    <div className="glass-card p-4">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-slate-900/[0.03] text-sm font-semibold text-slate-900">{pick.rank}</div>
            <div>
              <div className="text-sm font-semibold text-slate-900">{pick.name}</div>
              <div className="text-xs text-slate-500">{pick.symbol}</div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={() => onWatch?.(pick.symbol)} className="rounded-full px-2 py-1 text-xs text-slate-700 hover:bg-slate-900/[0.04]">⭐</button>
          <Link href={`/asset/${encodeURIComponent(pick.symbol.toLowerCase())}`} className="rounded-full bg-gradient-to-r from-neon-pink to-neon-blue px-3 py-2 text-xs font-semibold text-white">{t("scanner.viewAnalysis")}</Link>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <p className="text-xs text-slate-500">{t("scanner.columns.aiScore")}</p>
          <p className="text-lg font-bold text-slate-900">{pick.aiScore}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">{t("scanner.columns.confidence")}</p>
          <p className="text-lg font-bold text-slate-900">{pick.confidence}%</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">{t("scanner.columns.risk")}</p>
          <p className="text-lg font-bold text-slate-900">{pick.risk}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">{t("scanner.columns.price")}</p>
          <p className="text-lg font-bold text-slate-900">{pick.price}</p>
        </div>
      </div>

      <div className="mt-3 text-xs text-slate-500">
        <div>{t("scanner.columns.change24h")} {pick.change24h}% • {t("scanner.columns.volume")} {pick.volume}</div>
        <div className="mt-2">{t("scanner.columns.marketCap")} {pick.marketCap}</div>
      </div>

      <div className="mt-4">
        <p className="text-sm font-semibold text-slate-900">{t("scanner.aiReason")}</p>
        <ul className="mt-2 ml-4 list-disc text-xs text-slate-500">
          {pick.reason.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ul>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-500">
        <div>{t("scanner.columns.momentum")}: <span className="text-slate-900 font-semibold">{pick.momentum}</span></div>
        <div>{t("scanner.columns.newsScore")}: <span className="text-slate-900 font-semibold">{pick.newsScore}</span></div>
        <div>{t("scanner.columns.technicalScore")}: <span className="text-slate-900 font-semibold">{pick.technical}</span></div>
        <div>{t("scanner.columns.fundamentalScore")}: <span className="text-slate-900 font-semibold">{pick.fundamental}</span></div>
      </div>
    </div>
  );
}
