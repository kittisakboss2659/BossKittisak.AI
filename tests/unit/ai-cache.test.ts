import { describe, expect, it, vi } from "vitest";
import { hashKey } from "@/lib/ai/cache";

describe("hashKey", () => {
  it("is deterministic for identical input", () => {
    const a = hashKey(["asset", { symbol: "BTC", score: 70 }]);
    const b = hashKey(["asset", { symbol: "BTC", score: 70 }]);
    expect(a).toBe(b);
  });

  it("differs for different input", () => {
    const a = hashKey(["asset", { symbol: "BTC" }]);
    const b = hashKey(["asset", { symbol: "ETH" }]);
    expect(a).not.toBe(b);
  });
});

describe("TtlCache (via a fresh module instance)", () => {
  it("returns undefined before any set, and the value after set within TTL", async () => {
    vi.resetModules();
    const { aiResponseCache } = await import("@/lib/ai/cache");
    expect(aiResponseCache.get("missing-key")).toBeUndefined();

    aiResponseCache.set("k1", { hello: "world" }, 60_000);
    expect(aiResponseCache.get("k1")).toEqual({ hello: "world" });
  });

  it("expires an entry once its TTL has elapsed", async () => {
    vi.resetModules();
    vi.useFakeTimers();
    const { aiResponseCache } = await import("@/lib/ai/cache");

    aiResponseCache.set("k2", "value", 1000);
    expect(aiResponseCache.get("k2")).toBe("value");

    vi.advanceTimersByTime(1001);
    expect(aiResponseCache.get("k2")).toBeUndefined();

    vi.useRealTimers();
  });

  it("tracks hit/miss stats and cache size", async () => {
    vi.resetModules();
    const { aiResponseCache } = await import("@/lib/ai/cache");

    aiResponseCache.get("absent"); // miss
    aiResponseCache.set("present", 1, 60_000);
    aiResponseCache.get("present"); // hit

    expect(aiResponseCache.size).toBe(1);
    expect(aiResponseCache.stats.hits).toBe(1);
    expect(aiResponseCache.stats.misses).toBe(1);
  });
});
