import { Eye, Layers3, Wallet } from "lucide-react";

type UserSummaryProps = {
  displayName: string;
  watchlistCount: number;
  positionCount: number;
  investedValue: number;
};

export function UserSummary({ displayName, watchlistCount, positionCount, investedValue }: UserSummaryProps) {
  const cards = [
    { label: "Watchlist", value: watchlistCount.toLocaleString(), icon: Eye },
    { label: "Positions", value: positionCount.toLocaleString(), icon: Layers3 },
    { label: "Cost basis", value: `$${investedValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}`, icon: Wallet },
  ];

  return (
    <section className="rounded-3xl border border-white/10 bg-gradient-to-r from-neon-pink/10 to-neon-blue/10 p-5 sm:p-6">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
        <div><p className="text-sm text-zinc-400">Welcome back</p><h2 className="mt-1 text-2xl font-semibold text-white">{displayName}</h2></div>
        <div className="grid gap-3 sm:grid-cols-3">
          {cards.map(({ label, value, icon: Icon }) => <div key={label} className="flex min-w-40 items-center gap-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
            <Icon className="h-4 w-4 text-neon-blue" />
            <div><p className="text-xs text-zinc-500">{label}</p><p className="mt-0.5 font-semibold text-white">{value}</p></div>
          </div>)}
        </div>
      </div>
    </section>
  );
}
