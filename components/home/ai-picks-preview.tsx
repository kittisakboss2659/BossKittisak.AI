"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Pick = { symbol: string; aiScore: number; confidence: number };

const CATEGORIES: { key: string; title: string }[] = [
  { key: "crypto", title: "Best Crypto" },
  { key: "meme", title: "Best Meme Coin" },
  { key: "stocks", title: "Best Stock" },
  { key: "momentum", title: "Best Momentum Stock" },
];

function PickCard({ title, score, confidence, href }: { title: string; score: number; confidence: number; href: string }) {
  return (
    <div className="glass-card p-4">
      <p className="text-sm text-slate-500">{title}</p>
      <div className="mt-3 flex items-center justify-between">
        <div>
          <p className="text-2xl font-bold text-slate-900">AI Score {score}</p>
          <p className="mt-1 text-xs text-slate-500">Confidence {confidence}%</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <Link href={href} className="rounded-full bg-gradient-to-r from-neon-pink to-neon-blue px-3 py-2 text-xs font-semibold text-white">
            View Analysis
          </Link>
        </div>
      </div>
    </div>
  );
}

export function AIPicksPreview() {
  const [picks, setPicks] = useState<Record<string, Pick | null>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    Promise.all(
      CATEGORIES.map((category) =>
        fetch(`/api/ai-picks?category=${category.key}&period=7d`)
          .then(async (response) => {
            if (!response.ok) return null;
            const payload = (await response.json()) as { picks?: Pick[] };
            return payload.picks?.[0] ?? null;
          })
          .catch(() => null),
      ),
    ).then((results) => {
      if (!active) return;
      const next: Record<string, Pick | null> = {};
      CATEGORIES.forEach((category, index) => {
        next[category.key] = results[index];
      });
      setPicks(next);
      if (results.every((result) => result === null)) setError("Data unavailable");
    });

    return () => {
      active = false;
    };
  }, []);

  const loaded = Object.keys(picks).length > 0;

  return (
    <section className="py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-neon-blue">AI Picks</p>
          <h2 className="text-3xl font-bold sm:text-4xl">Top Opportunities</h2>
          <p className="mt-2 text-slate-500">Quick preview of AI top picks across categories.</p>
        </div>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        {!loaded && !error ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((category) => (
              <div key={category.key} className="glass-card h-28 animate-pulse" />
            ))}
          </div>
        ) : null}

        {loaded ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((category) => {
              const pick = picks[category.key];
              if (!pick) return null;
              return (
                <PickCard
                  key={category.key}
                  title={category.title}
                  score={pick.aiScore}
                  confidence={pick.confidence}
                  href={`/asset/${pick.symbol.toLowerCase()}`}
                />
              );
            })}
          </div>
        ) : null}
      </div>
    </section>
  );
}
