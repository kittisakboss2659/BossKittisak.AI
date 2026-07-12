"use client";

import { Globe, Link2, Sparkles } from "lucide-react";
import { useTranslation } from "@/components/i18n/translation-provider";

const footerLinks = {
  Product: ["Dashboard", "AI Analysis", "Markets", "API"],
  Company: ["About", "Blog", "Careers", "Contact"],
  Legal: ["Privacy", "Terms", "Disclaimer"],
};

export function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="border-t border-white/10 py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <a href="#" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-neon-pink to-neon-blue">
                <Sparkles className="h-4 w-4 text-white" />
              </span>
              <div className="flex flex-col">
                <span className="text-lg font-bold">{t("brand.full")}</span>
                <span className="text-xs text-zinc-400">{t("brand.tagline")}</span>
              </div>
            </a>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-zinc-400">{t("footer.description")}</p>
            <div className="mt-5 flex gap-3">
              <a
                href="#"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition-colors hover:border-neon-pink/50 hover:text-neon-pink"
                aria-label="Social"
              >
                <Globe className="h-4 w-4" />
              </a>
              <a
                href="#"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition-colors hover:border-neon-blue/50 hover:text-neon-blue"
                aria-label="Links"
              >
                <Link2 className="h-4 w-4" />
              </a>
            </div>
          </div>

          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h4 className="mb-4 text-sm font-semibold text-white">{category}</h4>
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link}>
                    <a
                      href="#"
                      className="text-sm text-zinc-400 transition-colors hover:text-white"
                    >
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 sm:flex-row">
          <p className="text-sm text-zinc-500">© {new Date().getFullYear()} {t("brand.full")}.</p>
          <p className="text-xs text-zinc-600">{t("footer.disclaimer")}</p>
        </div>
      </div>
    </footer>
  );
}
