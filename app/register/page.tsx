"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import PasswordStrength from "@/components/auth/password-strength";
import { useTranslation } from "@/components/i18n/translation-provider";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/validation";

export default function RegisterPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmationRequired, setConfirmationRequired] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name || undefined, email, password }),
      });
      const payload = (await response.json()) as { error?: string; requiresEmailConfirmation?: boolean };
      if (!response.ok) throw new Error(payload.error ?? "Could not create your account.");
      if (payload.requiresEmailConfirmation) {
        setConfirmationRequired(true);
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch (submitError: unknown) {
      setError(submitError instanceof Error ? submitError.message : "Could not create your account.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-[calc(100vh-73px)] items-center justify-center px-4 py-12">
      <section className="w-full max-w-md rounded-3xl border border-slate-900/[0.08] bg-white/80 p-6 shadow-2xl backdrop-blur sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-neon-blue">Boss AI</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">{t("auth.createAccount")}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">{t("auth.createAccountDescription")}</p>
        {confirmationRequired ? <div className="mt-7 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-4 text-sm leading-6 text-emerald-700" role="status">{t("auth.checkEmail")}</div> : <form onSubmit={submit} className="mt-7 space-y-4">
          <label className="block text-sm text-slate-700">{t("auth.nameOptional")}
            <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" className="mt-2 w-full rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-3 text-slate-900 outline-none focus:border-neon-blue" />
          </label>
          <label className="block text-sm text-slate-700">{t("auth.email")}
            <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" className="mt-2 w-full rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-3 text-slate-900 outline-none focus:border-neon-blue" />
          </label>
          <label className="block text-sm text-slate-700">{t("auth.password")}
            <input required minLength={MIN_PASSWORD_LENGTH} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" className="mt-2 w-full rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-3 text-slate-900 outline-none focus:border-neon-blue" />
          </label>
          <PasswordStrength value={password} />
          {error ? <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-600">{error}</p> : null}
          <button disabled={submitting} className="w-full rounded-xl bg-gradient-to-r from-neon-pink to-neon-blue px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">
            {submitting ? t("auth.creatingAccount") : t("auth.createAccount")}
          </button>
        </form>}
        <p className="mt-6 text-sm text-slate-500">{t("auth.alreadyHaveAccount")} <Link className="text-slate-900 underline underline-offset-4" href="/login">{t("auth.signIn")}</Link></p>
      </section>
    </main>
  );
}
