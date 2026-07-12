"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "@/components/i18n/translation-provider";
import { PageToolbar } from "@/components/navigation/page-toolbar";

type AISettingsPayload = {
  configured: boolean;
  provider: string;
  health: {
    lastSuccessAt: string | null;
    lastErrorAt: string | null;
    lastError: string | null;
    requestCount: number;
    errorCount: number;
    totalTokens: number;
    recentLogs: Array<{ at: string; level: "info" | "error"; message: string }>;
  };
  cache: { size: number; hits: number; misses: number };
};

export function AISettingsDashboard() {
  const { t } = useTranslation();
  const [data, setData] = useState<AISettingsPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/ai-settings", { cache: "no-store" })
      .then(async (response) => {
        const payload = (await response.json()) as AISettingsPayload & { error?: string };
        if (!response.ok) throw new Error(payload.error ?? "Unable to load AI settings.");
        return payload;
      })
      .then(setData)
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Unable to load AI settings."));
  }, []);

  return (
    <main className="min-h-[calc(100vh-73px)] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <PageToolbar
          items={[
            { label: t("nav.dashboard"), href: "/dashboard" },
            { label: t("nav.admin"), href: "/admin" },
            { label: t("adminAI.title"), href: "/admin/ai-settings" },
          ]}
        />
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-neon-blue">Operations · Super Admin</p>
        <h1 className="mt-2 text-3xl font-bold text-white">{t("adminAI.title")}</h1>
        <p className="mt-2 text-sm text-zinc-400">{t("adminAI.subtitle")}</p>

        {error ? <p role="alert" className="mt-6 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">{error}</p> : null}
        {!data && !error ? <div className="mt-8 h-64 animate-pulse rounded-3xl bg-white/5" /> : null}

        {data ? (
          <div className="mt-8 space-y-6">
            <div className="glass-card p-6">
              <div className="flex items-center gap-2">
                {data.configured ? <CheckCircle2 className="h-5 w-5 text-emerald-400" /> : <XCircle className="h-5 w-5 text-zinc-500" />}
                <p className="font-semibold text-white">{data.provider}</p>
                <span className={`ml-auto rounded-full px-3 py-1 text-xs font-semibold ${data.configured ? "bg-emerald-500/10 text-emerald-300" : "bg-white/5 text-zinc-400"}`}>
                  {data.configured ? t("adminIntegrations.configured") : t("adminIntegrations.notConfigured")}
                </span>
              </div>
              <p className="mt-3 text-sm text-zinc-400">{t("adminAI.keyHint")}</p>
              <p className="mt-1 text-xs text-zinc-500">{t("adminIntegrations.required")}: GEMINI_API_KEY</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="glass-card p-5">
                <p className="text-xs uppercase tracking-wide text-zinc-500">{t("adminAI.requests")}</p>
                <p className="mt-2 text-2xl font-bold text-white">{data.health.requestCount}</p>
              </div>
              <div className="glass-card p-5">
                <p className="text-xs uppercase tracking-wide text-zinc-500">{t("adminAI.errors")}</p>
                <p className="mt-2 text-2xl font-bold text-white">{data.health.errorCount}</p>
              </div>
              <div className="glass-card p-5">
                <p className="text-xs uppercase tracking-wide text-zinc-500">{t("adminAI.tokensUsed")}</p>
                <p className="mt-2 text-2xl font-bold text-white">{data.health.totalTokens.toLocaleString()}</p>
              </div>
              <div className="glass-card p-5">
                <p className="text-xs uppercase tracking-wide text-zinc-500">{t("adminAI.cacheSize")}</p>
                <p className="mt-2 text-2xl font-bold text-white">{data.cache.size}</p>
                <p className="mt-1 text-xs text-zinc-500">{data.cache.hits} {t("adminAI.hits")} · {data.cache.misses} {t("adminAI.misses")}</p>
              </div>
            </div>

            <div className="glass-card p-6">
              <p className="font-semibold text-white">{t("adminAI.health")}</p>
              <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-zinc-500">{t("adminAI.lastSuccess")}</dt>
                  <dd className="text-zinc-300">{data.health.lastSuccessAt ? new Date(data.health.lastSuccessAt).toLocaleString("en-US") : "—"}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">{t("adminAI.lastError")}</dt>
                  <dd className="text-zinc-300">{data.health.lastErrorAt ? new Date(data.health.lastErrorAt).toLocaleString("en-US") : "—"}</dd>
                </div>
              </dl>
              {data.health.lastError && <p className="mt-3 text-xs text-rose-300">{data.health.lastError}</p>}
            </div>

            <div className="glass-card p-6">
              <p className="font-semibold text-white">{t("adminAI.logs")}</p>
              {data.health.recentLogs.length === 0 ? (
                <p className="mt-3 text-sm text-zinc-500">{t("adminAI.noLogs")}</p>
              ) : (
                <ul className="mt-3 space-y-2 text-sm">
                  {data.health.recentLogs.map((log, index) => (
                    <li key={index} className={log.level === "error" ? "text-rose-300" : "text-zinc-400"}>
                      <span className="text-xs text-zinc-600">{new Date(log.at).toLocaleTimeString("en-US")}</span> — {log.message}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}
