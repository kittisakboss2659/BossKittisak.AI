"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "@/components/i18n/translation-provider";
import { PageToolbar } from "@/components/navigation/page-toolbar";

type IntegrationStatus = {
  id: string;
  name: string;
  configured: boolean;
  requiredEnvVars: string[];
  description: string;
  roadmapSprint: string;
};

export function IntegrationsDashboard() {
  const { t } = useTranslation();
  const [integrations, setIntegrations] = useState<IntegrationStatus[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/integrations", { cache: "no-store" })
      .then(async (response) => {
        const payload = (await response.json()) as { integrations?: IntegrationStatus[]; error?: string };
        if (!response.ok || !payload.integrations) throw new Error(payload.error ?? "Unable to load integration status.");
        return payload.integrations;
      })
      .then(setIntegrations)
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Unable to load integration status."));
  }, []);

  return (
    <main className="min-h-[calc(100vh-73px)] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <PageToolbar
          items={[
            { label: t("nav.dashboard"), href: "/dashboard" },
            { label: t("nav.admin"), href: "/admin" },
            { label: t("adminIntegrations.title"), href: "/admin/integrations" },
          ]}
        />
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-neon-blue">Operations · Super Admin</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">{t("adminIntegrations.title")}</h1>
        <p className="mt-2 text-sm text-slate-500">{t("adminIntegrations.subtitle")}</p>

        {error ? <p role="alert" className="mt-6 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600">{error}</p> : null}
        {!integrations && !error ? <div className="mt-8 h-64 animate-pulse rounded-3xl bg-slate-900/[0.03]" /> : null}

        {integrations ? (
          <div className="mt-8 space-y-4">
            {integrations.map((integration) => (
              <div key={integration.id} className="glass-card p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      {integration.configured ? <CheckCircle2 className="h-5 w-5 text-emerald-600" /> : <XCircle className="h-5 w-5 text-slate-500" />}
                      <p className="font-semibold text-slate-900">{integration.name}</p>
                      <span className="rounded-full border border-slate-900/[0.08] px-2 py-0.5 text-xs text-slate-500">{integration.roadmapSprint}</span>
                    </div>
                    {/* Name/description come from the server integration registry (internal ops
                        content) and are intentionally English-only, unlike customer-facing copy. */}
                    <p className="mt-2 text-sm text-slate-500">{integration.description}</p>
                    <p className="mt-2 text-xs text-slate-500">{t("adminIntegrations.required")}: {integration.requiredEnvVars.join(", ")}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${integration.configured ? "bg-emerald-500/10 text-emerald-600" : "bg-slate-900/[0.03] text-slate-500"}`}>
                    {integration.configured ? t("adminIntegrations.configured") : t("adminIntegrations.notConfigured")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </main>
  );
}
