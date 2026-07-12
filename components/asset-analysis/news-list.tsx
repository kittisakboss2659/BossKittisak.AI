import { useTranslation } from "@/components/i18n/translation-provider";

type NewsItem = {
  title: string;
  source: string;
  time: string;
};

type NewsListProps = {
  items: NewsItem[];
  sentiment?: "bullish" | "bearish" | "neutral" | null;
  summary?: string | null;
};

const SENTIMENT_STYLES = {
  bullish: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600",
  bearish: "border-rose-500/30 bg-rose-500/10 text-rose-600",
  neutral: "border-slate-900/[0.08] bg-slate-900/[0.03] text-slate-700",
} as const;

export function NewsList({ items, sentiment, summary }: NewsListProps) {
  const { t } = useTranslation();

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg font-semibold text-slate-900">{t("asset.latestNews")}</h3>
        {sentiment && <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${SENTIMENT_STYLES[sentiment]}`}>{sentiment}</span>}
      </div>
      {summary && <p className="mt-3 text-sm text-slate-500">{summary}</p>}
      {items.length === 0 && <p className="mt-5 text-sm text-slate-500">{t("asset.newsUnavailable")}</p>}
      <div className="mt-5 space-y-4">
        {items.map((item) => (
          <div key={item.title} className="rounded-2xl border border-slate-900/[0.08] bg-slate-900/[0.03] p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-slate-900">{item.title}</p>
              <span className="text-xs text-slate-500">{item.time}</span>
            </div>
            <p className="mt-2 text-sm text-slate-500">{item.source}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
