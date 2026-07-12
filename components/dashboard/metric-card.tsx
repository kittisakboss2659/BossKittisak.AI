import { ArrowDownRight, ArrowUpRight } from "lucide-react";

type MetricCardProps = {
  title: string;
  value: string;
  change: number;
  subtitle: string;
  accent: "pink" | "blue";
};

export function MetricCard({ title, value, change, subtitle, accent }: MetricCardProps) {
  const positive = change >= 0;

  return (
    <div className="glass-card p-5 transition-all hover:-translate-y-1 hover:border-slate-900/[0.14]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{value}</p>
        </div>
        <div
          className={`rounded-2xl px-3 py-2 text-sm font-semibold ${
            accent === "pink"
              ? "bg-neon-pink/10 text-neon-pink"
              : "bg-neon-blue/10 text-neon-blue"
          }`}
        >
          {positive ? "+" : ""}
          {change}%
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between text-sm">
        <span className={`inline-flex items-center gap-1 ${positive ? "text-emerald-600" : "text-red-600"}`}>
          {positive ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
          {positive ? "Momentum up" : "Momentum down"}
        </span>
        <span className="text-slate-500">{subtitle}</span>
      </div>
    </div>
  );
}
