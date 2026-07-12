import { AssetAnalysisPage } from "@/components/asset-analysis/asset-analysis-page";
import { getAssetAnalysisData } from "@/lib/asset-analysis";

export const dynamic = "force-dynamic";

export default async function AssetPage({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params;
  const data = await getAssetAnalysisData(decodeURIComponent(symbol));

  if (!data) {
    return (
      <main className="flex min-h-[calc(100vh-73px)] items-center justify-center px-4 py-12">
        <p className="rounded-2xl border border-red-500/30 bg-red-500/10 px-6 py-4 text-sm text-red-600">Data unavailable</p>
      </main>
    );
  }

  return <AssetAnalysisPage data={data} />;
}
