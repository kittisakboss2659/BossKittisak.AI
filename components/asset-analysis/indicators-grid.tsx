import { useTranslation } from "@/components/i18n/translation-provider";

type Indicator = {
  label: string;
  value: string;
};

type IndicatorsGridProps = {
  indicators: Indicator[];
};

export function IndicatorsGrid({ indicators }: IndicatorsGridProps) {
  const { t } = useTranslation();

  return (
    <div className="glass-card p-6">
      <h3 className="text-lg font-semibold text-white">{t("asset.technicalIndicators")}</h3>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {indicators.map((indicator) => (
          <div key={indicator.label} className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="text-sm text-zinc-500">{indicator.label}</p>
            <p className="mt-2 font-semibold text-white">{indicator.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
