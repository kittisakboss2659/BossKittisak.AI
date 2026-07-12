"use client";

export function WhySection() {
  return (
    <section className="py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-3xl font-bold sm:text-4xl">Why Boss AI?</h2>
        <p className="mt-4 text-lg text-zinc-400">
          Boss AI combines advanced machine learning models, live market data, and curated newsflows to give investors
          a single view of opportunity and risk. Get actionable AI scores, sentiment analysis, and signal-driven
          alerts tailored to crypto, stocks, and macro assets.
        </p>
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="glass-card p-6">
            <h3 className="text-lg font-semibold text-white">AI-first Research</h3>
            <p className="mt-2 text-sm text-zinc-400">Proprietary models that synthesize on-chain, social and price data.</p>
          </div>
          <div className="glass-card p-6">
            <h3 className="text-lg font-semibold text-white">Real-time Signals</h3>
            <p className="mt-2 text-sm text-zinc-400">Live feeds and alerts so you never miss a move.</p>
          </div>
          <div className="glass-card p-6">
            <h3 className="text-lg font-semibold text-white">Portfolio Edge</h3>
            <p className="mt-2 text-sm text-zinc-400">Track performance, risks, and AI-driven strategy insights.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
