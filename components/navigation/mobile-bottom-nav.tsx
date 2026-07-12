"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, BarChart3, Sparkles, Wallet, Settings } from "lucide-react";
import { useTranslation } from "@/components/i18n/translation-provider";

const AUTH_PATHS = new Set(["/login", "/register", "/forgot-password", "/reset-password"]);

const ITEMS = [
  { href: "/dashboard", icon: LayoutGrid, labelKey: "nav.dashboard" },
  { href: "/markets", icon: BarChart3, labelKey: "nav.markets" },
  { href: "/ai-picks", icon: Sparkles, labelKey: "nav.aiPicks" },
  { href: "/portfolio", icon: Wallet, labelKey: "nav.portfolio" },
  { href: "/settings", icon: Settings, labelKey: "nav.settings" },
] as const;

/** Fixed bottom navigation, mobile only (hidden at the `md` breakpoint,
 * where the existing sidebar/header navigation already covers this). Hidden
 * on pre-auth pages, where there is no authenticated app shell to jump
 * around in yet. */
export function MobileBottomNav() {
  const pathname = usePathname();
  const { t } = useTranslation();

  if (AUTH_PATHS.has(pathname)) return null;

  return (
    <nav
      aria-label="Primary mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-slate-900/[0.08] bg-white/85 py-1.5 backdrop-blur-xl md:hidden"
    >
      {ITEMS.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-purple ${
              active ? "text-neon-blue" : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            {t(item.labelKey)}
          </Link>
        );
      })}
    </nav>
  );
}
