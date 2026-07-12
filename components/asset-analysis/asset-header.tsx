import { Sparkles } from "lucide-react";

type AssetHeaderProps = {
  name: string;
  symbol: string;
  category: string;
  aiScore: number;
};

export function AssetHeader({ name, symbol, category }: AssetHeaderProps) {
  return (
    <div className="glass-card p-6 sm:p-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.24em] text-neon-pink">
            <Sparkles className="h-4 w-4" />
            {category}
          </div>
          <h1 className="mt-3 text-3xl font-semibold text-slate-900 sm:text-4xl">{name}</h1>
          <p className="mt-2 text-sm text-slate-500">{symbol.toUpperCase()}</p>
        </div>
      </div>
    </div>
  );
}
