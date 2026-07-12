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
      <h3 className="text-lg font-semibold text-white">{t("asset.relatedAssets")}</h3>
      {assets.length === 0 && <p className="mt-5 text-sm text-zinc-500">{t("asset.relatedAssetsUnavailable")}</p>}
      <div className="mt-5 space-y-3">
        {assets.map((asset) => (
          <div key={asset.symbol} className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
            <div>
              <p className="font-medium text-white">{asset.name}</p>
              <p className="text-sm text-zinc-500">{asset.symbol.toUpperCase()}</p>
            </div>
            <span className="text-sm text-zinc-300">{asset.price}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
