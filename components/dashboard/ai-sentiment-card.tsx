import { BrainCircuit, Sparkles } from "lucide-react";

type BreakdownItem = {
  label: string;
  value: number;
  color: "pink" | "blue";
};

type SentimentCardProps = {
  data: {
    overall: number;
    label: string;
    breakdown: BreakdownItem[];
    insights: string[];
  };
};

export function AiSentimentCard({ data }: SentimentCardProps) {
  return (
    <div className="glass-card p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-neon-pink">AI Market Sentiment</p>
          <h3 className="mt-2 text-xl font-semibold text-slate-900">{data.label} regime</h3>
        </div>
        <div className="rounded-2xl border border-neon-pink/20 bg-neon-pink/10 p-3 text-neon-pink">
          <BrainCircuit className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-6 flex items-center gap-5 rounded-3xl border border-slate-900/[0.08] bg-slate-900/[0.03] p-5">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-neon-pink to-neon-blue text-2xl font-semibold text-white">
          {data.overall}
        </div>
        <div>
          <p className="text-sm text-slate-500">Overall confidence</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{data.label}</p>
          <p className="mt-2 text-sm text-slate-500">Forward-looking signals remain constructive across macro and risk-on assets.</p>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {data.breakdown.map((item) => (
          <div key={item.label}>
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-slate-500">{item.label}</span>
              <span className="font-medium text-slate-900">{item.value}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-900/[0.05]">
              <div
                className={`h-full rounded-full ${item.color === "pink" ? "bg-gradient-to-r from-neon-pink to-neon-blue" : "bg-gradient-to-r from-neon-blue to-cyan-400"}`}
                style={{ width: `${item.value}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-2xl border border-slate-900/[0.08] bg-white/70 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-neon-blue">
          <Sparkles className="h-4 w-4" />
          Key insights
        </div>
        <ul className="mt-3 space-y-2 text-sm text-slate-500">
          {data.insights.map((insight) => (
            <li key={insight} className="flex gap-2">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-neon-pink" />
              <span>{insight}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
