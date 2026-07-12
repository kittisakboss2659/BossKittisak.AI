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
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-white/5 text-sm font-semibold text-white">{pick.rank}</div>
            <div>
              <div className="text-sm font-semibold text-white">{pick.name}</div>
              <div className="text-xs text-zinc-400">{pick.symbol}</div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={() => onWatch?.(pick.symbol)} className="rounded-full px-2 py-1 text-xs text-zinc-300 hover:bg-white/5">⭐</button>
          <Link href={`/asset/${encodeURIComponent(pick.symbol.toLowerCase())}`} className="rounded-full bg-gradient-to-r from-neon-pink to-neon-blue px-3 py-2 text-xs font-semibold text-white">{t("scanner.viewAnalysis")}</Link>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <p className="text-xs text-zinc-400">{t("scanner.columns.aiScore")}</p>
          <p className="text-lg font-bold text-white">{pick.aiScore}</p>
        </div>
        <div>
          <p className="text-xs text-zinc-400">{t("scanner.columns.confidence")}</p>
          <p className="text-lg font-bold text-white">{pick.confidence}%</p>
        </div>
        <div>
          <p className="text-xs text-zinc-400">{t("scanner.columns.risk")}</p>
          <p className="text-lg font-bold text-white">{pick.risk}</p>
        </div>
        <div>
          <p className="text-xs text-zinc-400">{t("scanner.columns.price")}</p>
          <p className="text-lg font-bold text-white">{pick.price}</p>
        </div>
      </div>

      <div className="mt-3 text-xs text-zinc-400">
        <div>{t("scanner.columns.change24h")} {pick.change24h}% • {t("scanner.columns.volume")} {pick.volume}</div>
        <div className="mt-2">{t("scanner.columns.marketCap")} {pick.marketCap}</div>
      </div>

      <div className="mt-4">
        <p className="text-sm font-semibold text-white">{t("scanner.aiReason")}</p>
        <ul className="mt-2 ml-4 list-disc text-xs text-zinc-400">
          {pick.reason.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ul>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-zinc-400">
        <div>{t("scanner.columns.momentum")}: <span className="text-white font-semibold">{pick.momentum}</span></div>
        <div>{t("scanner.columns.newsScore")}: <span className="text-white font-semibold">{pick.newsScore}</span></div>
        <div>{t("scanner.columns.technicalScore")}: <span className="text-white font-semibold">{pick.technical}</span></div>
        <div>{t("scanner.columns.fundamentalScore")}: <span className="text-white font-semibold">{pick.fundamental}</span></div>
      </div>
    </div>
  );
}
