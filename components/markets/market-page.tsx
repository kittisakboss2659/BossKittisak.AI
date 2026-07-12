"use client";
import React, { useEffect, useState } from "react";
import AssetCard, { type MarketAsset } from "./asset-card";
import { useTranslation } from "../i18n/translation-provider";
import { PageToolbar } from "@/components/navigation/page-toolbar";

const TABS = [
  { key: 'crypto', label: 'Crypto' },
  { key: 'meme', label: 'Meme Coins' },
  { key: 'us', label: 'US Stocks' },
  { key: 'thai', label: 'Thai Stocks' },
  { key: 'korea', label: 'Korea Stocks' },
  { key: 'etfs', label: 'ETFs' },
  { key: 'gold', label: 'Gold' },
  { key: 'forex', label: 'Forex' },
];

type MarketResponse = {
  topGainers: MarketAsset[];
  topLosers: MarketAsset[];
  mostActive: MarketAsset[];
  trending: MarketAsset[];
};

export default function MarketPage(){
  const { t } = useTranslation();
  const [tab, setTab] = useState('crypto');
  const [q, setQ] = useState('');
  const [data, setData] = useState<MarketResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(()=>{
    let mounted = true;
    fetch(`/api/markets?tab=${tab}&q=${encodeURIComponent(q)}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("Failed to load markets");
        return response.json() as Promise<MarketResponse>;
      })
      .then(j=>{ if(mounted) setData(j); })
      .catch((error: unknown)=>{ if(mounted) setError(error instanceof Error ? error.message : "Failed to load markets"); })
      .finally(()=>{ if(mounted) setLoading(false); });
    return ()=>{ mounted=false; }
  },[tab,q]);

  function viewAnalysis(symbol:string){
    window.location.href = `/asset/${symbol.toLowerCase()}`;
  }
  async function addToWatchlist(asset: MarketAsset){
    const response = await fetch("/api/watchlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: asset.name, symbol: asset.symbol, assetType: tab, lastPriceText: asset.price }),
    });
    if (response.status === 401) {
      window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    if (!response.ok) setError(t("portfolio.saveError"));
  }

  return (
    <div className="p-6">
      <PageToolbar items={[{ label: t("nav.dashboard"), href: "/dashboard" }, { label: t("markets.title"), href: "/markets" }]} />
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-extrabold text-slate-900">{t('markets.title')}</h1>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="markets-search">{t('markets.searchPlaceholder')}</label>
          <input id="markets-search" data-search-input value={q} onChange={(e)=>setQ(e.target.value)} placeholder={t('markets.searchPlaceholder')} className="rounded-xl border border-slate-900/[0.08] bg-white px-3 py-2 text-sm font-medium text-slate-900 shadow-sm outline-none focus:border-neon-purple" />
        </div>
      </div>

      <div className="flex gap-2 mb-4 flex-wrap" role="tablist" aria-label={t('markets.title')}>
        {TABS.map(tb=> (
          <button key={tb.key} onClick={()=>setTab(tb.key)} role="tab" aria-selected={tab===tb.key} className={`rounded-full px-3.5 py-2 text-sm font-semibold transition-all ${tab===tb.key ? 'gradient-brand text-white shadow-neon-pink':'border border-slate-900/[0.08] bg-slate-900/[0.03] text-slate-600 hover:bg-slate-900/[0.06]'}`}>{tb.label}</button>
        ))}
      </div>

      {loading && <div className="py-8 text-center text-sm font-medium text-slate-500">Loading markets...</div>}
      {error && <div className="py-8 text-center text-sm font-medium text-red-600">{error}</div>}

      {data && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h3 className="text-lg font-semibold mb-3">{t('markets.topGainers')}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {data.topGainers.map((a)=> (
                <AssetCard key={a.symbol} asset={a} onView={viewAnalysis} onAdd={addToWatchlist} />
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-3">{t('markets.topLosers')}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {data.topLosers.map((a)=> (
                <AssetCard key={a.symbol} asset={a} onView={viewAnalysis} onAdd={addToWatchlist} />
              ))}
            </div>

            <h3 className="text-lg font-semibold mt-6 mb-3">{t('markets.mostActive')}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {data.mostActive.map((a)=> (
                <AssetCard key={`ma-${a.symbol}`} asset={a} onView={viewAnalysis} onAdd={addToWatchlist} />
              ))}
            </div>

            <h3 className="text-lg font-semibold mt-6 mb-3">{t('markets.trending')}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {data.trending.map((a)=> (
                <AssetCard key={`tr-${a.symbol}`} asset={a} onView={viewAnalysis} onAdd={addToWatchlist} />
              ))}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
