"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Locale } from "@/lib/translations";
import { resolveTranslation, translations } from "@/lib/translations";

const STORAGE_KEY = "bk_locale";

const TranslationContext = createContext<{
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, values?: Record<string, string | number>) => string;
}>({
  locale: "en",
  setLocale: () => {},
  t: (key) => key,
});

export function TranslationProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  // initialize from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as Locale | null;
      if (saved && (saved === "en" || saved === "th")) {
        queueMicrotask(() => setLocaleState(saved));
      }
    } catch {
      // ignore
    }
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      // ignore
    }
  }, []);

  // Keep <html lang> in sync with the active locale (WCAG 3.1.1) — the root
  // layout is a Server Component and can't know the client-persisted locale
  // ahead of time, so this is corrected client-side after mount/change.
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const t = useCallback(
    (key: string, values?: Record<string, string | number>) => {
      const text = resolveTranslation(locale, key);
      if (!values) return text;

      return Object.entries(values).reduce((result, [name, value]) => {
        return result.replaceAll(`{${name}}`, String(value));
      }, text);
    },
    [locale],
  );

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);

  return (
    <TranslationContext.Provider value={value}>
      <div className="min-h-screen">{children}</div>
    </TranslationContext.Provider>
  );
}

export function useTranslation() {
  return useContext(TranslationContext);
}

export function LanguageSwitcher() {
  const { locale, setLocale } = useTranslation();
  const languages = [
    { code: "en" as const, label: translations.en.language.english },
    { code: "th" as const, label: translations.th.language.thai },
  ];

  return (
    <div className="flex items-center gap-2 rounded-full border border-slate-900/[0.08] bg-slate-900/[0.03] p-1">
      {languages.map((language) => (
        <button
          key={language.code}
          type="button"
          onClick={() => setLocale(language.code)}
          className={`rounded-full px-3 py-1.5 text-sm transition-colors ${
            locale === language.code ? "bg-gradient-to-r from-neon-pink to-neon-blue text-white" : "text-slate-500 hover:text-slate-900"
          }`}
        >
          {language.label}
        </button>
      ))}
    </div>
  );
}
