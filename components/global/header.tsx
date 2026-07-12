"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useTranslation, LanguageSwitcher } from "@/components/i18n/translation-provider";
import { BrandMark } from "@/components/global/brand-mark";

type SessionUser = { id: string; email: string | null; displayName: string | null };

export function GlobalHeader() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [sessionReady, setSessionReady] = useState(false);

  useEffect(() => {
    let active = true;

    fetch("/api/auth/session", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return { user: null };
        return (await response.json()) as { user: SessionUser | null };
      })
      .then((payload) => {
        if (active) setUser(payload.user);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setSessionReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const navItems = [
    { label: t("nav.dashboard"), href: "/dashboard" },
    { label: t("nav.markets"), href: "/markets" },
    { label: t("nav.scanner"), href: "/scanner" },
    { label: t("nav.aiPicks"), href: "/ai-picks" },
    { label: t("nav.aiAnalysis"), href: "/analysis" },
    { label: t("nav.aiChat"), href: "/ai-chat" },
    { label: t("nav.portfolio"), href: "/portfolio" },
  ];

  return (
    <div className="sticky top-0 z-50 px-3 pt-3 sm:px-4">
      <header className="glass mx-auto flex max-w-7xl items-center justify-between gap-4 rounded-3xl px-4 py-2.5 shadow-[0_8px_30px_rgba(15,23,42,0.08)] sm:px-6">
        <Link href="/" className="flex items-center gap-3">
          <BrandMark size={40} />
          <div className="hidden flex-col leading-tight sm:flex">
            <span className="text-sm font-extrabold text-slate-900">{t("brand.full")}</span>
            <span className="text-xs font-medium text-slate-500">{t("brand.tagline")}</span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 text-sm font-semibold text-slate-500 md:flex">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.label}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-3.5 py-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-purple ${
                  active ? "gradient-brand text-white shadow-neon-pink" : "hover:bg-slate-900/[0.05] hover:text-slate-900"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <LanguageSwitcher />
          {sessionReady && user ? <>
            <Link href="/dashboard" className="hidden max-w-40 truncate rounded-full px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-900/[0.05] hover:text-slate-900 sm:block">{user.displayName || user.email || t("auth.account")}</Link>
            <form action="/api/auth/logout" method="post">
              <button className="hidden rounded-full border border-slate-900/[0.08] px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-900/[0.05] hover:text-slate-900 sm:block" type="submit">{t("auth.signOut")}</button>
            </form>
          </> : sessionReady ? <>
            <Link href="/login" className="hidden rounded-full px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-900/[0.05] hover:text-slate-900 sm:block">{t("auth.signIn")}</Link>
            <Link href="/register" className="btn-gradient hidden rounded-full px-4 py-2 text-sm font-bold sm:block">{t("auth.getStarted")}</Link>
          </> : <div className="hidden h-9 w-40 animate-pulse rounded-full bg-slate-900/[0.05] sm:block" aria-hidden="true" />}
        </div>
      </header>
    </div>
  );
}
