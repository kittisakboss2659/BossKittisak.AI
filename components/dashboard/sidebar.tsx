"use client";

import { BarChart3, BellRing, Compass, Home, LayoutGrid, Settings, Sparkles, Wallet } from "lucide-react";
import Link from "next/link";
import { useTranslation } from "@/components/i18n/translation-provider";

export function DashboardSidebar() {
  const { t } = useTranslation();

  const navItems = [
    { label: t("sidebar.overview"), href: "/dashboard", icon: LayoutGrid, active: true },
    { label: t("sidebar.markets"), href: "/markets", icon: BarChart3, active: false },
    { label: t("sidebar.aiPicks"), href: "/ai-picks", icon: Sparkles, active: false },
    { label: t("sidebar.watchlist"), href: "/scanner", icon: Compass, active: false },
    { label: t("sidebar.portfolio"), href: "/portfolio", icon: Wallet, active: false },
    { label: t("sidebar.alerts"), href: "/ai-picks", icon: BellRing, active: false },
    { label: t("sidebar.settings"), href: "/settings", icon: Settings, active: false },
  ];

  return (
    <aside className="w-full border-b border-white/10 bg-black/20 p-4 backdrop-blur-xl lg:w-72 lg:border-b-0 lg:border-r lg:p-6">
      <div className="flex items-center justify-between lg:block">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-neon-pink to-neon-blue shadow-neon-pink">
            <Sparkles className="h-5 w-5 text-white" />
          </span>
          <div>
            <p className="text-lg font-semibold tracking-tight text-white">{t("brand.full")}</p>
            <p className="text-sm text-zinc-500">{t("sidebar.subtitle")}</p>
          </div>
        </Link>
        <Link href="/" className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 text-zinc-400 transition-colors hover:text-white lg:hidden">
          <Home className="h-4 w-4" />
        </Link>
      </div>

      <nav className="mt-8 space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;

          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition-all ${
                item.active
                  ? "bg-gradient-to-r from-neon-pink/20 to-neon-blue/20 text-white"
                  : "text-zinc-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-8 rounded-3xl border border-neon-blue/30 bg-neon-blue/10 p-5">
        <p className="text-sm font-semibold text-white">{t("sidebar.aiPulse")}</p>
        <p className="mt-2 text-3xl font-bold text-neon-blue">87%</p>
        <p className="mt-2 text-sm text-zinc-400">{t("sidebar.aiPulseDesc")}</p>
      </div>
    </aside>
  );
}
