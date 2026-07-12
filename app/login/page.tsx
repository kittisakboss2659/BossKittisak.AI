"use client";
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useTranslation } from '@/components/i18n/translation-provider';
import { BrandMark } from '@/components/global/brand-mark';

export default function LoginPage(){
  const { t } = useTranslation();
  const router = useRouter();
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [show,setShow] = useState(false);
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState<string | null>(null);

  async function onSubmit(e:React.FormEvent){
    e.preventDefault();
    setLoading(true); setError(null);
    try{
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? 'Login failed');

      const requestedPath = new URLSearchParams(window.location.search).get('next');
      const destination = requestedPath?.startsWith('/') && !requestedPath.startsWith('//') ? requestedPath : '/dashboard';
      router.push(destination);
      router.refresh();
    }catch(error: unknown){ setError(error instanceof Error ? error.message : 'Login failed'); }
    finally{ setLoading(false); }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-12">
      <div className="pointer-events-none fixed inset-0 grid-bg" />
      <div className="orb orb-pink -left-24 -top-24 h-72 w-72" />
      <div className="orb orb-blue -bottom-24 -right-24 h-72 w-72" />

      <div className="glass-card animate-fade-in relative w-full max-w-md p-8 sm:p-10">
        <Link href="/" className="mb-6 flex items-center gap-3">
          <BrandMark size={44} />
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-extrabold text-slate-900">Boss AI</span>
            <span className="text-xs font-medium text-slate-500">AI Investment Intelligence</span>
          </div>
        </Link>

        <h1 className="text-2xl font-extrabold text-slate-900">{t('auth.loginTitle')||'Login'}</h1>
        <p className="mt-1 text-sm font-medium text-slate-500">{t('auth.loginSubtitle')||'Access your Boss AI account'}</p>

        <form onSubmit={onSubmit} className="mt-7 space-y-4">
          <div>
            <label htmlFor="login-email" className="text-xs font-semibold text-slate-500">{t('auth.email')}</label>
            <input id="login-email" required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-900/[0.08] bg-white px-4 py-3 text-sm font-medium text-slate-900 shadow-sm outline-none transition-colors focus:border-neon-purple" />
          </div>
          <div>
            <label htmlFor="login-password" className="text-xs font-semibold text-slate-500">{t('auth.password')}</label>
            <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-slate-900/[0.08] bg-white px-4 py-1 shadow-sm focus-within:border-neon-purple">
              <input id="login-password" required type={show? 'text':'password'} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="w-full bg-transparent py-2 text-sm font-medium text-slate-900 outline-none" />
              <button type="button" onClick={()=>setShow(s=>!s)} aria-label={t(show ? 'auth.hide' : 'auth.show')} className="text-xs font-semibold text-neon-purple">{show ? t('auth.hide') : t('auth.show')}</button>
            </div>
          </div>
          <div className="flex items-center justify-end">
            <Link href="/forgot-password" className="text-xs font-semibold text-neon-purple hover:text-neon-pink">{t('auth.forgot')||'Forgot password?'}</Link>
          </div>

          {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-600">{error}</div>}

          <button className="btn-gradient w-full rounded-xl py-3 text-sm font-bold disabled:opacity-60" disabled={loading}>{loading ? t('auth.signingIn') : t('auth.signIn')}</button>
        </form>

        <div className="mt-6 text-center text-sm font-medium text-slate-500">{t('auth.noAccount')||"Don't have an account?"} <Link href="/register" className="font-bold text-neon-purple hover:text-neon-pink">{t('auth.register')}</Link></div>
      </div>
    </div>
  );
}
