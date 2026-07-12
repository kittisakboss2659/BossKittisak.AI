import { useTranslation } from "@/components/i18n/translation-provider";

type ScoreCardProps = {
  title: string;
  score: number;
  label: string;
};

export function ScoreCard({ title, score, label }: ScoreCardProps) {
  const { t } = useTranslation();

  return (
    <div className="glass-card p-6">
      <p className="text-sm text-zinc-400">{title === "AI Score" ? t("asset.aiScore") : title}</p>
      <div className="mt-4 flex items-end gap-3">
        <p className="text-4xl font-semibold text-white">{score}</p>
        <span className="text-sm text-zinc-500">/ 100</span>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-gradient-to-r from-neon-pink to-neon-blue" style={{ width: `${score}%` }} />
      </div>
      <p className="mt-3 text-sm text-zinc-400">{label === "Composite probability of continuation" ? t("asset.aiScoreLabel") : label}</p>
    </div>
  );
}
