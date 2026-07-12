import { useTranslation } from "@/components/i18n/translation-provider";

type SummaryCardProps = {
  title: string;
  summary: string;
  strengths?: string[];
  risksList?: string[];
  bullCase?: string[];
  bearCase?: string[];
  catalysts?: string[];
  recommendation?: string;
  aiAvailable?: boolean;
};

export function SummaryCard({ title, summary, strengths = [], risksList = [], bullCase = [], bearCase = [], catalysts = [], recommendation, aiAvailable }: SummaryCardProps) {
  const { t } = useTranslation();

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg font-semibold text-white">{title === "AI Summary" ? t("asset.aiSummary") : title}</h3>
        {aiAvailable === false && (
          <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-zinc-500">
            {t("asset.aiUnavailableBadge")}
          </span>
        )}
      </div>
      <p className="mt-3 text-sm leading-7 text-zinc-400">{summary}</p>

      {recommendation && (
        <p className="mt-3 text-sm font-medium text-neon-blue">{t("asset.recommendation")}: {recommendation}</p>
      )}

      {(bullCase.length > 0 || strengths.length > 0) && (
        <div className="mt-4">
          <h4 className="text-sm font-medium text-emerald-300">{t("asset.strengths")}</h4>
          <ul className="mt-2 list-inside list-disc text-sm text-zinc-400">
            {[...bullCase, ...strengths].map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      )}

      {(bearCase.length > 0 || risksList.length > 0) && (
        <div className="mt-4">
          <h4 className="text-sm font-medium text-rose-300">{t("asset.risks")}</h4>
          <ul className="mt-2 list-inside list-disc text-sm text-zinc-400">
            {[...bearCase, ...risksList].map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      )}

      {catalysts.length > 0 && (
        <div className="mt-4">
          <h4 className="text-sm font-medium text-amber-300">{t("asset.catalysts")}</h4>
          <ul className="mt-2 list-inside list-disc text-sm text-zinc-400">
            {catalysts.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
