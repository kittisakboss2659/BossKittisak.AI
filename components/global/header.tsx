"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useTranslation, LanguageSwitcher } from "@/components/i18n/translation-provider";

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
    <header className="sticky top-0 z-50 border-b border-white/10 bg-black/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-neon-pink to-neon-blue text-sm font-semibold text-white">B</span>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-bold text-white">{t("brand.full")}</span>
            <span className="text-xs text-zinc-400">{t("brand.tagline")}</span>
          </div>
        </Link>

        <nav className="hidden items-center gap-2 text-sm text-zinc-400 md:flex">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.label}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-3 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-blue ${
                  active ? "bg-white/10 text-white" : "hover:bg-white/5 hover:text-white"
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
            <Link href="/dashboard" className="hidden max-w-40 truncate rounded-full px-3 py-2 text-sm text-zinc-300 hover:bg-white/5 hover:text-white sm:block">{user.displayName || user.email || t("auth.account")}</Link>
            <form action="/api/auth/logout" method="post">
              <button className="hidden rounded-full border border-white/10 px-3 py-2 text-sm text-zinc-300 hover:bg-white/5 hover:text-white sm:block" type="submit">{t("auth.signOut")}</button>
            </form>
          </> : sessionReady ? <>
            <Link href="/login" className="hidden rounded-full px-3 py-2 text-sm text-zinc-300 hover:bg-white/5 hover:text-white sm:block">{t("auth.signIn")}</Link>
            <Link href="/register" className="hidden rounded-full bg-gradient-to-r from-neon-pink to-neon-blue px-4 py-2 text-sm font-semibold text-white sm:block">{t("auth.getStarted")}</Link>
          </> : <div className="hidden h-9 w-40 animate-pulse rounded-full bg-white/5 sm:block" aria-hidden="true" />}
        </div>
      </div>
    </header>
  );
}
