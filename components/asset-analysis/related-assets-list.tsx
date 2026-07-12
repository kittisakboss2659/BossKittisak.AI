import { useTranslation } from "@/components/i18n/translation-provider";

type RelatedAsset = {
  name: string;
  symbol: string;
  price: string;
};

type RelatedAssetsListProps = {
  assets: RelatedAsset[];
};

export function RelatedAssetsList({ assets }: RelatedAssetsListProps) {
  const { t } = useTranslation();

  return (
    <div className="glass-card p-6">
      <h3 className="text-lg font-semibold text-slate-900">{t("asset.relatedAssets")}</h3>
      {assets.length === 0 && <p className="mt-5 text-sm text-slate-500">{t("asset.relatedAssetsUnavailable")}</p>}
      <div className="mt-5 space-y-3">
        {assets.map((asset) => (
          <div key={asset.symbol} className="flex items-center justify-between rounded-2xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-4 py-3">
            <div>
              <p className="font-medium text-slate-900">{asset.name}</p>
              <p className="text-sm text-slate-500">{asset.symbol.toUpperCase()}</p>
            </div>
            <span className="text-sm text-slate-700">{asset.price}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
