import { useTranslation } from "@/components/i18n/translation-provider";

type TradingViewChartProps = {
  symbol: string;
  name: string;
};

export function TradingViewChart({ symbol, name }: TradingViewChartProps) {
  const { t } = useTranslation();
  const chartSymbol = symbol.toUpperCase();

  return (
    <div className="glass-card overflow-hidden p-0">
      <div className="border-b border-slate-900/[0.08] px-6 py-5">
        <h3 className="text-lg font-semibold text-slate-900">{t("asset.tradingViewChart")}</h3>
        <p className="mt-1 text-sm text-slate-500">{t("asset.chartSubtitle", { name })}</p>
      </div>
      <div className="h-[420px] w-full">
        <iframe
          title={`${name} chart`}
          src={`https://s.tradingview.com/widgetembed/?frameElementId=tradingview_${chartSymbol}&symbol=${encodeURIComponent(chartSymbol)}&interval=1D&theme=dark&style=1&locale=en&toolbarbg=0f172a&studies=%5B%5D&hide_side_toolbar=false&allow_symbol_change=true&save_image=false`}
          className="h-full w-full border-0"
        />
      </div>
    </div>
  );
}
