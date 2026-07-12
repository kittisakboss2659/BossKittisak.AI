"use client";

import { featureCards } from "@/lib/data";

export function FeaturesSection() {
  return (
    <section className="py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 text-center">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-neon-blue">Features</p>
          <h2 className="text-3xl font-bold sm:text-4xl">Built for investors</h2>
          <p className="mt-2 text-slate-500">AI-powered tools to scan, score, and execute smarter trades.</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featureCards.map((f) => (
            <div key={f.title} className="glass-card p-6">
              <h3 className="text-lg font-semibold text-slate-900">{f.title}</h3>
              <p className="mt-2 text-sm text-slate-500">{f.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
