"use client";

import { FormEvent, useEffect, useState } from "react";
import { useTranslation } from "@/components/i18n/translation-provider";
import { PageToolbar } from "@/components/navigation/page-toolbar";

type Profile = { email: string; displayName: string; locale: "en" | "th"; createdAt: string };

export function ProfileSettings() {
  const { t, setLocale } = useTranslation();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [locale, setProfileLocale] = useState<"en" | "th">("en");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/profile", { cache: "no-store" })
      .then(async (response) => {
        const payload = (await response.json()) as { profile?: Profile; error?: string };
        if (!response.ok || !payload.profile) throw new Error(payload.error ?? t("profile.loadError"));
        return payload.profile;
      })
      .then((nextProfile) => {
        setProfile(nextProfile);
        setDisplayName(nextProfile.displayName);
        setProfileLocale(nextProfile.locale);
      })
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : t("profile.loadError")));
  }, [t]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setSaved(false);

    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, locale }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? t("profile.saveError"));
      setLocale(locale);
      setSaved(true);
    } catch (saveError: unknown) {
      setError(saveError instanceof Error ? saveError.message : t("profile.saveError"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-[calc(100vh-73px)] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl">
        <PageToolbar items={[{ label: t("nav.dashboard"), href: "/dashboard" }, { label: t("nav.settings"), href: "/settings" }]} />
      </div>
      <section className="mx-auto max-w-2xl rounded-3xl border border-slate-900/[0.08] bg-white/80 p-6 shadow-2xl backdrop-blur sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-neon-blue">{t("profile.eyebrow")}</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">{t("profile.title")}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">{t("profile.description")}</p>

        {!profile && !error ? <div className="mt-7 h-64 animate-pulse rounded-2xl bg-slate-900/[0.03]" /> : null}
        {profile ? <form onSubmit={submit} className="mt-7 space-y-5">
          <label className="block text-sm text-slate-700">{t("profile.email")}
            <input disabled value={profile.email} className="mt-2 w-full rounded-xl border border-slate-900/[0.08] bg-white/[0.03] px-3 py-3 text-slate-500" />
          </label>
          <label className="block text-sm text-slate-700">{t("profile.displayName")}
            <input required maxLength={80} value={displayName} onChange={(event) => setDisplayName(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-3 text-slate-900 outline-none focus:border-neon-blue" />
          </label>
          <label className="block text-sm text-slate-700">{t("profile.language")}
            <select value={locale} onChange={(event) => setProfileLocale(event.target.value as "en" | "th")} className="mt-2 w-full rounded-xl border border-slate-900/[0.08] bg-[#f1f5f9] px-3 py-3 text-slate-900 outline-none focus:border-neon-blue">
              <option value="en">English</option>
              <option value="th">ไทย</option>
            </select>
          </label>
          {error ? <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-600">{error}</p> : null}
          {saved ? <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700">{t("profile.saved")}</p> : null}
          <button disabled={submitting} className="rounded-xl bg-gradient-to-r from-neon-pink to-neon-blue px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">{submitting ? t("profile.saving") : t("profile.save")}</button>
        </form> : null}
      </section>
    </main>
  );
}
