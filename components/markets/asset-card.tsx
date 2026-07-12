"use client";
import React from "react";
import { useTranslation } from "../i18n/translation-provider";

export type MarketAsset = {
  symbol: string;
  name: string;
  price: string;
  change: number;
  volume: string;
  marketCap: string;
  aiScore: number;
  confidence: number;
  risk: "Low" | "Moderate" | "High";
};

type Props = {
  asset: MarketAsset;
  onView?: (symbol:string)=>void;
  onAdd?: (asset: MarketAsset)=>void;
};

export default function AssetCard({ asset, onView, onAdd }: Props) {
  const { t } = useTranslation();
  return (
    <div className="card-lift glass-card p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="gradient-brand flex h-10 w-10 items-center justify-center rounded-xl text-sm font-extrabold text-white">{asset.symbol.slice(0, 4)}</div>
          <div>
            <div className="text-sm font-bold text-slate-900">{asset.name}</div>
            <div className="text-xs font-medium text-slate-500">{asset.symbol}</div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-lg font-bold text-slate-900">{asset.price}</div>
          <div className={`text-sm font-semibold ${asset.change>=0? 'text-emerald-600':'text-red-600'}`}>{asset.change}%</div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-medium text-slate-500">
        <div>{t('markets.marketCap')}: <span className="font-semibold text-slate-900">{asset.marketCap}</span></div>
        <div>{t('markets.volume')}: <span className="font-semibold text-slate-900">{asset.volume}</span></div>
        <div>{t('markets.aiScore')}: <span className="font-semibold text-slate-900">{asset.aiScore}</span></div>
        <div>{t('markets.confidence')}: <span className="font-semibold text-slate-900">{asset.confidence}%</span></div>
      </div>

      <div className="mt-4 flex gap-2">
        <button onClick={()=>onView && onView(asset.symbol)} className="rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-900/[0.06] hover:text-slate-900">{t('markets.viewAnalysis')}</button>
        <button onClick={()=>onAdd && onAdd(asset)} className="rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-900/[0.06] hover:text-slate-900">{t('markets.addToWatchlist')}</button>
      </div>
    </div>
  );
}
