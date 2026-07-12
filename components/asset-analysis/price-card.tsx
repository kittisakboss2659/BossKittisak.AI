import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { useTranslation } from "@/components/i18n/translation-provider";

type PriceCardProps = {
  currentPrice: string;
  change: number;
  marketCap?: string;
  volume?: string;
  subtitle?: string;
};

export function PriceCard({ currentPrice, change, marketCap, volume, subtitle }: PriceCardProps) {
  const { t } = useTranslation();
  const positive = change >= 0;

  return (
    <div className="glass-card p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">{t("asset.livePrice")}</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{currentPrice}</p>
          <p className="mt-2 text-sm text-slate-500">{subtitle ?? t("asset.updatedInRealTime")}</p>
        </div>
        <div className={`rounded-2xl px-3 py-2 text-sm font-semibold ${positive ? "bg-emerald-500/10 text-emerald-600" : "bg-red-500/10 text-red-600"}`}>
          {positive ? <ArrowUpRight className="mr-1 inline h-4 w-4" /> : <ArrowDownRight className="mr-1 inline h-4 w-4" />}
          {change.toFixed(1)}%
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-900/[0.08] bg-slate-900/[0.03] p-4">
          <p className="text-sm text-slate-500">{t("asset.marketCap")}</p>
          <p className="mt-1 font-semibold text-slate-900">{marketCap ?? "—"}</p>
        </div>
        <div className="rounded-2xl border border-slate-900/[0.08] bg-slate-900/[0.03] p-4">
          <p className="text-sm text-slate-500">{t("asset.volume")}</p>
          <p className="mt-1 font-semibold text-slate-900">{volume ?? "—"}</p>
        </div>
      </div>
    </div>
  );
}
