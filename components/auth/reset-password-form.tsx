"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import PasswordStrength from "@/components/auth/password-strength";
import { useTranslation } from "@/components/i18n/translation-provider";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/validation";

export function ResetPasswordForm() {
  const { t } = useTranslation();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [complete, setComplete] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Unable to reset password.");
      setComplete(true);
    } catch (submitError: unknown) {
      setError(submitError instanceof Error ? submitError.message : "Unable to reset password.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-[calc(100vh-73px)] items-center justify-center px-4 py-12">
      <section className="w-full max-w-md rounded-3xl border border-slate-900/[0.08] bg-white/80 p-6 shadow-2xl backdrop-blur sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-neon-blue">{t("auth.recovery")}</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">{t("auth.choosePassword")}</h1>
        {complete ? <div className="mt-6"><p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-3 text-sm text-emerald-700">{t("auth.passwordUpdated")}</p><Link href="/login" className="mt-5 inline-flex rounded-xl bg-gradient-to-r from-neon-pink to-neon-blue px-4 py-3 text-sm font-semibold text-white">{t("auth.signIn")}</Link></div> : <form onSubmit={submit} className="mt-7 space-y-4">
          <label className="block text-sm text-slate-700">{t("auth.newPassword")}
            <input required minLength={MIN_PASSWORD_LENGTH} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" className="mt-2 w-full rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-3 text-slate-900 outline-none focus:border-neon-blue" />
          </label>
          <PasswordStrength value={password} />
          {error ? <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-600">{error}</p> : null}
          <button disabled={submitting} className="w-full rounded-xl bg-gradient-to-r from-neon-pink to-neon-blue px-4 py-3 font-semibold text-white disabled:opacity-60">{submitting ? t("auth.updating") : t("auth.updatePassword")}</button>
        </form>}
      </section>
    </main>
  );
}
