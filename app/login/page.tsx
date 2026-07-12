"use client";
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from '@/components/i18n/translation-provider';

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
    <div className="min-h-screen flex items-center justify-center bg-[#05060a]">
      <div className="w-full max-w-md p-6 rounded-xl border border-white/5 bg-gradient-to-br from-[#07111a] to-[#04060b] shadow-lg">
        <h1 className="text-2xl font-bold mb-2">{t('auth.loginTitle')||'Login'}</h1>
        <p className="text-sm text-zinc-400 mb-6">{t('auth.loginSubtitle')||'Access your Boss AI account'}</p>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="text-xs text-zinc-400">{t('auth.email')}</label>
            <input id="login-email" required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className="w-full mt-1 px-3 py-2 rounded bg-[#07111a] border border-[#12202b]" />
          </div>
          <div>
            <label htmlFor="login-password" className="text-xs text-zinc-400">{t('auth.password')}</label>
            <div className="flex items-center gap-2">
              <input id="login-password" required type={show? 'text':'password'} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="w-full mt-1 px-3 py-2 rounded bg-[#07111a] border border-[#12202b]" />
              <button type="button" onClick={()=>setShow(s=>!s)} aria-label={t(show ? 'auth.hide' : 'auth.show')} className="text-sm text-zinc-400">{show ? t('auth.hide') : t('auth.show')}</button>
            </div>
          </div>
          <div className="flex items-center justify-end">
            <a href="/forgot-password" className="text-sm text-zinc-400">{t('auth.forgot')||'Forgot password?'}</a>
          </div>

          {error && <div className="text-sm text-red-400">{error}</div>}

          <div>
            <button className="w-full py-2 bg-[#0b8bff] text-black rounded-md" disabled={loading}>{loading ? t('auth.signingIn') : t('auth.signIn')}</button>
          </div>

        </form>

        <div className="mt-4 text-sm text-zinc-400">{t('auth.noAccount')||"Don't have an account?"} <a href="/register" className="text-white">{t('auth.register')}</a></div>
      </div>
    </div>
  );
}
