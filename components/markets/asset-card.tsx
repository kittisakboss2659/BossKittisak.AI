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
    <div className="bg-gradient-to-br from-[#0b0f17] to-[#071021] border border-[#18202b] rounded-xl p-4 shadow-neon">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-md bg-[#0e1b2a] flex items-center justify-center text-xl font-bold">{asset.symbol}</div>
          <div>
            <div className="text-sm font-semibold">{asset.name}</div>
            <div className="text-xs text-gray-400">{asset.symbol}</div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-lg font-semibold">{asset.price}</div>
          <div className={`text-sm ${asset.change>=0? 'text-green-400':'text-red-400'}`}>{asset.change}%</div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-gray-300">
        <div>{t('markets.marketCap')}: <span className="text-white">{asset.marketCap}</span></div>
        <div>{t('markets.volume')}: <span className="text-white">{asset.volume}</span></div>
        <div>{t('markets.aiScore')}: <span className="text-white">{asset.aiScore}</span></div>
        <div>{t('markets.confidence')}: <span className="text-white">{asset.confidence}%</span></div>
      </div>

      <div className="mt-4 flex gap-2">
        <button onClick={()=>onView && onView(asset.symbol)} className="px-3 py-1 bg-[#081123] border border-[#1b2840] rounded-md text-sm hover:bg-[#0b1730]">{t('markets.viewAnalysis')}</button>
        <button onClick={()=>onAdd && onAdd(asset)} className="px-3 py-1 bg-[#081123] border border-[#1b2840] rounded-md text-sm hover:bg-[#0b1730]">{t('markets.addToWatchlist')}</button>
      </div>
    </div>
  );
}
