"use client";

import React from "react";

export function Tabs<T extends string>({
  items,
  activeKey,
  onChange,
}: {
  items: { key: T; label: string }[];
  activeKey: T;
  onChange: (k: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist">
      {items.map((it) => (
        <button
          key={it.key}
          onClick={() => onChange(it.key)}
          role="tab"
          aria-selected={activeKey === it.key}
          className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${
            activeKey === it.key ? "bg-gradient-to-r from-neon-pink to-neon-blue text-white" : "bg-white/3 text-zinc-300 hover:bg-white/5"
          }`}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}
