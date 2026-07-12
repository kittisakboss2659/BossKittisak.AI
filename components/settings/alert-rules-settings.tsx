"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { useTranslation } from "@/components/i18n/translation-provider";

type AlertRule = {
  id: string;
  symbol: string;
  condition_type: string;
  threshold: number | string;
  is_active: boolean;
  created_at: string;
};

const CONDITION_KEYS = [
  "price_above",
  "price_below",
  "change_percent_above",
  "change_percent_below",
  "boss_score_above",
  "boss_score_below",
  "risk_above",
] as const;

export function AlertRulesSettings() {
  const { t } = useTranslation();
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/alerts", { cache: "no-store" });
      const payload = (await response.json()) as { rules?: AlertRule[]; error?: string };
      if (!response.ok) throw new Error(payload.error ?? t("profile.loadError"));
      setRules(payload.rules ?? []);
      setError(null);
    } catch (loadError: unknown) {
      setError(loadError instanceof Error ? loadError.message : t("profile.loadError"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  async function addRule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const form = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symbol: form.get("symbol"),
          conditionType: form.get("conditionType"),
          threshold: form.get("threshold"),
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? t("profile.saveError"));
      event.currentTarget.reset();
      await load();
    } catch (saveError: unknown) {
      setError(saveError instanceof Error ? saveError.message : t("profile.saveError"));
    } finally {
      setSubmitting(false);
    }
  }

  async function removeRule(id: string) {
    const response = await fetch(`/api/alerts?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (response.ok) setRules((current) => current.filter((rule) => rule.id !== id));
    else setError(t("profile.saveError"));
  }

  return (
    <section className="mx-auto mt-8 max-w-2xl rounded-3xl border border-slate-900/[0.08] bg-white/80 p-6 shadow-2xl backdrop-blur sm:p-8">
      <p className="text-sm font-semibold uppercase tracking-[0.24em] text-neon-blue">{t("alerts.title")}</p>
      <h2 className="mt-2 text-2xl font-bold text-slate-900">{t("alerts.subtitle")}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-500">{t("alerts.description")}</p>

      {error ? <p role="alert" className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-600">{error}</p> : null}

      <form onSubmit={addRule} className="mt-6 grid gap-3 sm:grid-cols-3">
        <label className="sr-only" htmlFor="alert-symbol">{t("alerts.symbolPlaceholder")}</label>
        <input id="alert-symbol" required name="symbol" maxLength={32} placeholder={t("alerts.symbolPlaceholder")} className="rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-3 text-slate-900 outline-none focus:border-neon-blue" />
        <label className="sr-only" htmlFor="alert-condition">{t("alerts.title")}</label>
        <select id="alert-condition" name="conditionType" className="rounded-xl border border-slate-900/[0.08] bg-[#f1f5f9] px-3 py-3 text-slate-900">
          {CONDITION_KEYS.map((key) => (
            <option key={key} value={key}>{t(`alerts.conditions.${key}`)}</option>
          ))}
        </select>
        <label className="sr-only" htmlFor="alert-threshold">{t("alerts.thresholdPlaceholder")}</label>
        <input id="alert-threshold" required name="threshold" type="number" step="any" placeholder={t("alerts.thresholdPlaceholder")} className="rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-3 text-slate-900 outline-none focus:border-neon-blue" />
        <button disabled={submitting} className="rounded-xl bg-gradient-to-r from-neon-pink to-neon-blue px-4 py-3 text-sm font-semibold text-white disabled:opacity-60 sm:col-span-3">
          {submitting ? t("alerts.saving") : t("alerts.addRule")}
        </button>
      </form>

      {loading ? (
        <div className="mt-6 h-24 animate-pulse rounded-2xl bg-slate-900/[0.03]" />
      ) : rules.length > 0 ? (
        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-900/[0.08] bg-white/70">
          {rules.map((rule) => (
            <div key={rule.id} className="flex items-center justify-between gap-3 border-b border-slate-900/[0.08] px-4 py-3 last:border-0">
              <p className="text-sm text-slate-700">
                <span className="font-semibold text-slate-900">{rule.symbol}</span> · {t(`alerts.conditions.${rule.condition_type}`)} {rule.threshold}
              </p>
              <button onClick={() => removeRule(rule.id)} className="rounded-lg p-2 text-slate-500 hover:bg-red-500/10 hover:text-red-600" aria-label={`${t("alerts.remove")} ${rule.symbol}`}>
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-6 text-sm text-slate-500">{t("alerts.noRules")}</p>
      )}
    </section>
  );
}
