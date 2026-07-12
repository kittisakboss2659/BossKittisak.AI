"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useTranslation } from "@/components/i18n/translation-provider";

export type Crumb = { label: string; href: string };

/** Every crumb, including the current page, is a real clickable link (the
 * current page's link is a harmless no-op to itself) — the current page is
 * additionally marked with aria-current="page" and styled distinctly so it
 * still reads as "you are here" for sighted and screen-reader users alike. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const { t } = useTranslation();

  if (items.length === 0) return null;

  return (
    <nav aria-label={t("nav.breadcrumbLabel")} className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm">
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        return (
          <span key={item.href} className="flex items-center gap-1.5">
            {index > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />}
            <Link
              href={item.href}
              aria-current={isLast ? "page" : undefined}
              className={
                isLast
                  ? "truncate font-medium text-slate-900"
                  : "truncate text-slate-500 transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-purple rounded"
              }
            >
              {item.label}
            </Link>
          </span>
        );
      })}
    </nav>
  );
}
