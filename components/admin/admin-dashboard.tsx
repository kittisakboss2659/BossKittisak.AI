"use client";

import { Activity, Eye, Plug, ShieldCheck, Sparkles, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useTranslation } from "@/components/i18n/translation-provider";
import { PageToolbar } from "@/components/navigation/page-toolbar";

type Stats = {
  users: number;
  confirmed_users: number;
  watchlist_items: number;
  portfolio_positions: number;
  portfolios: number;
  admins?: number;
  super_admins?: number;
};

export function AdminDashboard() {
  const { t } = useTranslation();
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/stats", { cache: "no-store" })
      .then(async (response) => {
        const payload = (await response.json()) as { stats?: Stats; error?: string };
        if (!response.ok || !payload.stats) throw new Error(payload.error ?? "Unable to load admin data.");
        return payload.stats;
      })
      .then(setStats)
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Unable to load admin data."));
  }, []);

  const cards = stats ? [
    { label: "Users", value: stats.users, icon: Users },
    { label: "Confirmed users", value: stats.confirmed_users, icon: ShieldCheck },
    { label: "Admins", value: stats.admins ?? 0, icon: ShieldCheck },
    { label: "Super admins", value: stats.super_admins ?? 0, icon: ShieldCheck },
    { label: "Portfolios", value: stats.portfolios, icon: Wallet },
    { label: "Positions", value: stats.portfolio_positions, icon: Activity },
    { label: "Watchlist items", value: stats.watchlist_items, icon: Eye },
  ] : [];

  return <main className="min-h-[calc(100vh-73px)] px-4 py-10 sm:px-6 lg:px-8"><div className="mx-auto max-w-7xl">
    <PageToolbar items={[{ label: t("nav.dashboard"), href: "/dashboard" }, { label: t("nav.admin"), href: "/admin" }]} />
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-neon-blue">Operations</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">Admin Dashboard</h1>
        <p className="mt-2 text-sm text-slate-500">Private platform health and adoption overview.</p>
      </div>
      <div className="flex gap-3">
        <Link href="/admin/integrations" className="inline-flex items-center gap-2 rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-4 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-900/[0.06]">
          <Plug className="h-4 w-4" /> Integrations
        </Link>
        <Link href="/admin/ai-settings" className="inline-flex items-center gap-2 rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-4 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-900/[0.06]">
          <Sparkles className="h-4 w-4" /> AI Settings
        </Link>
      </div>
    </div>
    {error ? <p role="alert" className="mt-6 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600">{error}</p> : null}
    {!stats && !error ? <div className="mt-8 h-36 animate-pulse rounded-3xl bg-slate-900/[0.03]" /> : null}
    <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(({ label, value, icon: Icon }) => <div key={label} className="glass-card p-5"><Icon className="h-5 w-5 text-neon-blue"/><p className="mt-5 text-sm text-slate-500">{label}</p><p className="mt-1 text-3xl font-bold text-slate-900">{value.toLocaleString()}</p></div>)}</div>
  </div></main>;
}
