import { useTranslation } from "@/components/i18n/translation-provider";

type RiskMeterCardProps = {
  risk: number;
  label: string;
};

export function RiskMeterCard({ risk, label }: RiskMeterCardProps) {
  const { t } = useTranslation();

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-900">{t("asset.riskMeter")}</h3>
        <span className="text-sm text-slate-500">{label}</span>
      </div>
      <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-900/[0.05]">
        <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-500 to-red-500" style={{ width: `${risk}%` }} />
      </div>
      <p className="mt-4 text-sm text-slate-500">{t("asset.riskMeterLabel", { risk })}</p>
    </div>
  );
}
