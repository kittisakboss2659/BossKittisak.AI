import { useTranslation } from "@/components/i18n/translation-provider";

type SupportResistanceCardProps = {
  supports: { s1: string; s2: string };
  resistances: { r1: string; r2: string };
};

export function SupportResistanceCard({ supports, resistances }: SupportResistanceCardProps) {
  const { t } = useTranslation();

  return (
    <div className="glass-card p-6">
      <h3 className="text-lg font-semibold text-slate-900">{t("asset.supportResistance")}</h3>
      <div className="mt-5 grid gap-4 grid-cols-2">
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4">
          <p className="text-sm text-emerald-600">{t("asset.support")}</p>
          <p className="mt-2 text-lg font-semibold text-slate-900">S1: {supports.s1}</p>
          <p className="mt-1 text-sm text-slate-500">S2: {supports.s2}</p>
        </div>
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4">
          <p className="text-sm text-red-600">{t("asset.resistance")}</p>
          <p className="mt-2 text-lg font-semibold text-slate-900">R1: {resistances.r1}</p>
          <p className="mt-1 text-sm text-slate-500">R2: {resistances.r2}</p>
        </div>
      </div>
    </div>
  );
}
