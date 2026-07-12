"use client";

import { BarChart3, BellRing, Compass, Home, LayoutGrid, Settings, Sparkles, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslation } from "@/components/i18n/translation-provider";
import { BrandMark } from "@/components/global/brand-mark";

export function DashboardSidebar() {
  const { t } = useTranslation();
  const pathname = usePathname();

  const navItems = [
    { label: t("sidebar.overview"), href: "/dashboard", icon: LayoutGrid },
    { label: t("sidebar.markets"), href: "/markets", icon: BarChart3 },
    { label: t("sidebar.aiPicks"), href: "/ai-picks", icon: Sparkles },
    { label: t("sidebar.watchlist"), href: "/scanner", icon: Compass },
    { label: t("sidebar.portfolio"), href: "/portfolio", icon: Wallet },
    { label: t("sidebar.alerts"), href: "/ai-picks", icon: BellRing },
    { label: t("sidebar.settings"), href: "/settings", icon: Settings },
  ];

  return (
    <aside className="w-full border-b border-slate-900/[0.08] bg-white/70 p-4 backdrop-blur-xl lg:w-72 lg:border-b-0 lg:border-r lg:p-6">
      <div className="flex items-center justify-between lg:block">
        <Link href="/" className="flex items-center gap-3">
          <BrandMark size={44} />
          <div>
            <p className="text-lg font-extrabold tracking-tight text-slate-900">{t("brand.full")}</p>
            <p className="text-sm font-medium text-slate-500">{t("sidebar.subtitle")}</p>
          </div>
        </Link>
        <Link href="/" className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-900/[0.08] text-slate-500 transition-colors hover:text-slate-900 lg:hidden">
          <Home className="h-4 w-4" />
        </Link>
      </div>

      <nav className="mt-8 space-y-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.label}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`group flex items-center gap-3 rounded-2xl px-4 py-3.5 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-purple ${
                active
                  ? "gradient-brand text-white shadow-neon-pink"
                  : "text-slate-500 hover:translate-x-0.5 hover:bg-slate-900/[0.05] hover:text-slate-900"
              }`}
            >
              <Icon className={`h-5 w-5 transition-transform duration-200 ${active ? "" : "group-hover:scale-110"}`} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-8 rounded-3xl border border-neon-blue/20 bg-gradient-to-br from-neon-purple/10 to-neon-blue/10 p-5">
        <p className="text-sm font-bold text-slate-900">{t("sidebar.aiPulse")}</p>
        <p className="gradient-text mt-2 text-3xl font-extrabold">87%</p>
        <p className="mt-2 text-sm font-medium text-slate-500">{t("sidebar.aiPulseDesc")}</p>
      </div>
    </aside>
  );
}
