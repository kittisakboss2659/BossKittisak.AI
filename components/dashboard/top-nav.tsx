"use client";

import { Bell, Search, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export function DashboardTopNav() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const symbol = query.trim();
    if (symbol) router.push(`/asset/${encodeURIComponent(symbol)}`);
  }

  return (
    <header className="border-b border-slate-900/[0.08] bg-white/70 px-4 py-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-neon-blue">Live Command Center</p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-900">Dashboard</h1>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <form onSubmit={search} className="flex items-center gap-2 rounded-2xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-4 py-3 text-sm text-slate-500">
            <Search className="h-4 w-4" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full bg-transparent outline-none placeholder:text-slate-500 sm:w-48"
              placeholder="Search assets"
              data-search-input
            />
          </form>
          <button onClick={() => router.push("/ai-picks")} className="flex items-center justify-center rounded-2xl border border-slate-900/[0.08] bg-slate-900/[0.03] p-3 text-slate-700 transition-colors hover:text-slate-900" aria-label="View AI picks">
            <Bell className="h-4 w-4" />
          </button>
          <button onClick={() => router.push("/scanner")} className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-neon-pink to-neon-blue px-4 py-3 text-sm font-semibold text-white shadow-neon-pink">
            <Sparkles className="h-4 w-4" />
            Launch AI Scan
          </button>
        </div>
      </div>
    </header>
  );
}
