"use client";

import { ArrowRight, Brain, TrendingUp, Zap } from "lucide-react";
import Link from "next/link";
import { heroStats } from "@/lib/data";
import { useTranslation } from "@/components/i18n/translation-provider";

export function Hero() {
  const { t } = useTranslation();

  return (
    <section className="relative overflow-hidden pt-32 pb-20 sm:pt-40 sm:pb-28">
      <div className="pointer-events-none absolute inset-0">
        <div className="orb orb-pink -top-32 left-1/4 h-96 w-96" />
        <div className="orb orb-blue top-20 right-0 h-80 w-80" />
        <div className="orb orb-pink bottom-0 left-1/2 h-64 w-64 -translate-x-1/2" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-slate-900/[0.08] bg-slate-900/[0.03] px-4 py-1.5 text-sm backdrop-blur-sm">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-neon-pink opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-neon-pink" />
            </span>
            <span className="text-slate-700">{t("hero.liveTag")}</span>
          </div>

          <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-6xl lg:text-7xl">{t("hero.title")}</h1>
 
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-500 sm:text-xl">{t("hero.subtitle")}</p>
 
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href="/analysis" className="group flex items-center gap-2 rounded-xl bg-gradient-to-r from-neon-pink to-neon-blue px-8 py-3.5 text-base font-semibold text-white shadow-neon-pink transition-all hover:scale-105 hover:opacity-90">
              <Brain className="h-5 w-5" />
              {t("hero.ctaStart")}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link href="/dashboard" className="flex items-center gap-2 rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-8 py-3.5 text-base font-semibold text-slate-900 backdrop-blur-sm transition-all hover:bg-slate-900/[0.06]">
              <TrendingUp className="h-5 w-5 text-neon-blue" />
              {t("hero.ctaDashboard")}
            </Link>
          </div>
        </div>

        <div className="mx-auto mt-16 grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-3">
          {heroStats.map((stat) => (
            <div key={stat.label} className="glass-card p-5 text-center">
              <p className="text-2xl font-bold gradient-text">{stat.value}</p>
              <p className="mt-1 text-sm text-slate-500">{t(`hero.stat.${stat.label}`)}</p>
            </div>
          ))}
        </div>

        <div className="glass-card mx-auto mt-8 flex max-w-2xl items-center gap-4 p-4 sm:p-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-neon-pink/10">
            <Zap className="h-6 w-6 text-neon-pink" />
          </div>
          <div className="text-left">
            <p className="text-sm font-medium text-slate-900">{t("hero.alertTitle")}</p>
            <p className="text-sm text-slate-500">{t("hero.alertText")} <span className="font-semibold text-neon-pink">92/100</span></p>
          </div>
          <span className="ml-auto hidden shrink-0 rounded-lg bg-neon-pink/10 px-3 py-1 text-xs font-semibold text-neon-pink sm:block">{t("hero.live")}</span>
        </div>
      </div>
    </section>
  );
}
