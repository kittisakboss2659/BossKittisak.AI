"use client";

import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useTranslation } from "@/components/i18n/translation-provider";
import { PageToolbar } from "@/components/navigation/page-toolbar";
import { LedgerSection } from "@/components/portfolio/ledger-section";

type WatchlistItem = {
  id: string;
  symbol: string;
  name: string;
  asset_type: string;
  last_price_text: string | null;
  created_at: string;
};

type Position = {
  id: string;
  symbol: string;
  name: string;
  asset_type: string;
  quantity: number | string;
  average_cost: number | string;
  currency: string;
};

export function PortfolioPage() {
  const { t } = useTranslation();
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const [watchlistResponse, portfolioResponse] = await Promise.all([
        fetch("/api/watchlist", { cache: "no-store" }),
        fetch("/api/portfolio", { cache: "no-store" }),
      ]);
      const watchlistPayload = (await watchlistResponse.json()) as { items?: WatchlistItem[]; error?: string };
      const portfolioPayload = (await portfolioResponse.json()) as { positions?: Position[]; error?: string };
      if (!watchlistResponse.ok || !portfolioResponse.ok) {
        throw new Error(watchlistPayload.error ?? portfolioPayload.error ?? t("portfolio.loadError"));
      }
      setWatchlist(watchlistPayload.items ?? []);
      setPositions(portfolioPayload.positions ?? []);
      setError(null);
    } catch (loadError: unknown) {
      setError(loadError instanceof Error ? loadError.message : t("portfolio.loadError"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  async function removeWatchlistItem(symbol: string) {
    const response = await fetch(`/api/watchlist?symbol=${encodeURIComponent(symbol)}`, { method: "DELETE" });
    if (response.ok) setWatchlist((items) => items.filter((item) => item.symbol !== symbol));
    else setError(t("portfolio.removeError"));
  }

  async function removePosition(symbol: string) {
    const response = await fetch(`/api/portfolio?symbol=${encodeURIComponent(symbol)}`, { method: "DELETE" });
    if (response.ok) setPositions((items) => items.filter((item) => item.symbol !== symbol));
    else setError(t("portfolio.removeError"));
  }

  async function addPosition(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const form = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/portfolio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symbol: form.get("symbol"),
          name: form.get("name"),
          assetType: form.get("assetType") || "unknown",
          quantity: form.get("quantity"),
          averageCost: form.get("averageCost"),
          currency: form.get("currency") || "USD",
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? t("portfolio.saveError"));
      event.currentTarget.reset();
      setShowForm(false);
      await load();
    } catch (saveError: unknown) {
      setError(saveError instanceof Error ? saveError.message : t("portfolio.saveError"));
    } finally {
      setSubmitting(false);
    }
  }

  const investedValue = positions.reduce(
    (sum, position) => sum + Number(position.quantity) * Number(position.average_cost),
    0,
  );

  return (
    <main className="min-h-[calc(100vh-73px)] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-8">
        <PageToolbar items={[{ label: t("nav.dashboard"), href: "/dashboard" }, { label: t("portfolio.title"), href: "/portfolio" }]} />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-neon-blue">{t("portfolio.eyebrow")}</p>
            <h1 className="mt-2 text-3xl font-bold text-white">{t("portfolio.title")}</h1>
            <p className="mt-2 text-sm text-zinc-400">{t("portfolio.description")}</p>
          </div>
          <button onClick={() => setShowForm((value) => !value)} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-neon-pink to-neon-blue px-4 py-3 text-sm font-semibold text-white">
            <Plus className="h-4 w-4" /> {t("portfolio.addPosition")}
          </button>
        </div>

        {error ? <p role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</p> : null}

        {showForm ? <form onSubmit={addPosition} className="grid gap-4 rounded-3xl border border-white/10 bg-black/30 p-5 sm:grid-cols-2 lg:grid-cols-3">
          <input required name="symbol" maxLength={32} placeholder={t("portfolio.symbol")} className="rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-white outline-none focus:border-neon-blue" />
          <input required name="name" maxLength={120} placeholder={t("portfolio.assetName")} className="rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-white outline-none focus:border-neon-blue" />
          <select name="assetType" className="rounded-xl border border-white/10 bg-[#07111a] px-3 py-3 text-white">
            <option value="crypto">Crypto</option><option value="stock">Stock</option><option value="etf">ETF</option><option value="gold">Gold</option><option value="forex">Forex</option>
          </select>
          <input required name="quantity" type="number" min="0" step="any" placeholder={t("portfolio.quantity")} className="rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-white outline-none focus:border-neon-blue" />
          <input required name="averageCost" type="number" min="0" step="any" placeholder={t("portfolio.averageCost")} className="rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-white outline-none focus:border-neon-blue" />
          <input required name="currency" defaultValue="USD" pattern="[A-Za-z]{3}" maxLength={3} placeholder="USD" className="rounded-xl border border-white/10 bg-white/5 px-3 py-3 uppercase text-white outline-none focus:border-neon-blue" />
          <button disabled={submitting} className="rounded-xl bg-neon-blue px-4 py-3 text-sm font-semibold text-black disabled:opacity-60">{submitting ? t("portfolio.saving") : t("portfolio.savePosition")}</button>
        </form> : null}

        <section>
          <div className="mb-4 flex items-end justify-between gap-3">
            <div><h2 className="text-xl font-semibold text-white">{t("portfolio.holdings")}</h2><p className="mt-1 text-sm text-zinc-400">{t("portfolio.investedValue")}: ${investedValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</p></div>
            <span className="rounded-full border border-white/10 px-3 py-1 text-sm text-zinc-400">{positions.length}</span>
          </div>
          {loading ? <div className="h-40 animate-pulse rounded-3xl bg-white/5" /> : positions.length ? <div className="overflow-hidden rounded-3xl border border-white/10 bg-black/20">
            {positions.map((position) => <div key={position.id} className="flex items-center gap-4 border-b border-white/10 px-5 py-4 last:border-0">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-neon-pink/30 to-neon-blue/30 text-sm font-semibold text-white">{position.symbol.slice(0, 4)}</div>
              <Link href={`/asset/${encodeURIComponent(position.symbol)}`} className="min-w-0 flex-1"><p className="font-semibold text-white">{position.name}</p><p className="text-sm text-zinc-400">{position.quantity} × {position.currency} {Number(position.average_cost).toLocaleString()}</p></Link>
              <button onClick={() => removePosition(position.symbol)} className="rounded-xl p-2 text-zinc-400 hover:bg-red-500/10 hover:text-red-300" aria-label={`${t("portfolio.remove")} ${position.symbol}`}><Trash2 className="h-4 w-4" /></button>
            </div>)}
          </div> : <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-10 text-center text-sm text-zinc-400">{t("portfolio.noPositions")}</div>}
        </section>

        <section>
          <div className="mb-4 flex items-end justify-between gap-3"><div><h2 className="text-xl font-semibold text-white">{t("portfolio.watchlist")}</h2><p className="mt-1 text-sm text-zinc-400">{t("portfolio.watchlistDescription")}</p></div><span className="rounded-full border border-white/10 px-3 py-1 text-sm text-zinc-400">{watchlist.length}</span></div>
          {loading ? <div className="h-40 animate-pulse rounded-3xl bg-white/5" /> : watchlist.length ? <div className="overflow-hidden rounded-3xl border border-white/10 bg-black/20">
            {watchlist.map((item) => <div key={item.id} className="flex items-center gap-4 border-b border-white/10 px-5 py-4 last:border-0">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-neon-pink/30 to-neon-blue/30 text-sm font-semibold text-white">{item.symbol.slice(0, 4)}</div>
              <Link href={`/asset/${encodeURIComponent(item.symbol)}`} className="min-w-0 flex-1"><p className="font-semibold text-white">{item.name}</p><p className="text-sm text-zinc-400">{item.symbol}{item.last_price_text ? ` · ${item.last_price_text}` : ""}</p></Link>
              <button onClick={() => removeWatchlistItem(item.symbol)} className="rounded-xl p-2 text-zinc-400 hover:bg-red-500/10 hover:text-red-300" aria-label={`${t("portfolio.remove")} ${item.symbol}`}><Trash2 className="h-4 w-4" /></button>
            </div>)}
          </div> : <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-12 text-center"><p className="text-sm text-zinc-400">{t("portfolio.noWatchlist")}</p><Link href="/markets" className="mt-5 inline-flex rounded-xl bg-gradient-to-r from-neon-pink to-neon-blue px-4 py-3 text-sm font-semibold text-white">{t("portfolio.explore")}</Link></div>}
        </section>

        <LedgerSection />
      </div>
    </main>
  );
}
