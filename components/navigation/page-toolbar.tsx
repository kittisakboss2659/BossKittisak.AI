"use client";

import { ArrowLeft, Home } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslation } from "@/components/i18n/translation-provider";
import { Breadcrumbs, type Crumb } from "@/components/navigation/breadcrumbs";
import { goBack } from "@/components/navigation/go-back";

/** Sticky Back + Home + Breadcrumb strip, added above each page's existing
 * title/content — never replaces a page's own heading, so no page's
 * typography or spacing changes. Sticks directly below the site header
 * (both use `sticky top-0`; as siblings in normal document flow this stacks
 * correctly without a hardcoded offset). Deliberately does not bleed to the
 * viewport edge — pages use differing container padding (`p-6` in some,
 * `px-4 py-8 sm:px-6 lg:px-8` in others), so it stays a normal in-flow
 * element sized to whatever container it's placed in, rather than guessing
 * a matching negative margin per page. Omit on the Dashboard/Home page per
 * the Back/Home button spec — there is nowhere more "home" to go back to. */
export function PageToolbar({ items }: { items: Crumb[] }) {
  const router = useRouter();
  const { t } = useTranslation();

  return (
    <div className="sticky top-0 z-40 mb-4 rounded-2xl border border-slate-900/[0.08] bg-background/80 px-3 py-2.5 backdrop-blur-xl">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => goBack(router)}
          aria-label={t("nav.back")}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-900/[0.08] bg-slate-900/[0.03] text-slate-700 transition-colors hover:bg-slate-900/[0.06] hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-purple"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => router.push("/dashboard")}
          aria-label={t("nav.home")}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-900/[0.08] bg-slate-900/[0.03] text-slate-700 transition-colors hover:bg-slate-900/[0.06] hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-purple"
        >
          <Home className="h-4 w-4" />
        </button>
        <span className="mx-1 h-4 w-px shrink-0 bg-slate-900/[0.05]" aria-hidden="true" />
        <Breadcrumbs items={items} />
      </div>
    </div>
  );
}
