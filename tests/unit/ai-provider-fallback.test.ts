import { describe, expect, it, beforeEach, vi } from "vitest";

const assetContext = {
  symbol: "BTC",
  name: "Bitcoin",
  category: "Crypto",
  currentPrice: "$64,000",
  changePct: 3.14,
  bossScore: 72,
  confidence: 61,
  risk: 40,
  riskLabel: "Moderate" as const,
  indicators: [{ label: "RSI", value: "65" }],
  supports: { s1: "$62,000", s2: "$60,000" },
  resistances: { r1: "$66,000", r2: "$68,000" },
};

describe("getAIProvider() without GEMINI_API_KEY", () => {
  beforeEach(() => {
    vi.resetModules();
    delete process.env.GEMINI_API_KEY;
  });

  it("reports itself unconfigured", async () => {
    const { getAIProvider, isAIConfigured } = await import("@/lib/integrations/ai-provider");
    expect(isAIConfigured()).toBe(false);
    expect(getAIProvider().isConfigured()).toBe(false);
  });

  it("falls back to a deterministic asset narrative built from the real supplied numbers, never a fabricated one", async () => {
    const { getAIProvider } = await import("@/lib/integrations/ai-provider");
    const result = await getAIProvider().generateAssetNarrative(assetContext);

    expect(result.available).toBe(false);
    expect(result.provider).toBe("deterministic-fallback");
    expect(result.narrative).not.toBeNull();
    // The real Boss Score, confidence, risk, and change values must appear
    // verbatim — this proves the fallback derives from real data, not a
    // canned phrase unrelated to the actual asset.
    expect(result.narrative!.summary).toContain("72");
    expect(result.narrative!.summary).toContain("61%");
    expect(result.narrative!.summary).toContain("Moderate".toLowerCase());
    expect(result.narrative!.summary).toContain("3.14%");
    expect(result.narrative!.reasoning).toMatch(/no generative model was consulted/i);
  });

  it("gives an explicit unavailable chat reply rather than a generated-sounding one", async () => {
    const { getAIProvider } = await import("@/lib/integrations/ai-provider");
    const reply = await getAIProvider().chat({ message: "hi", history: [], groundingData: "" });
    expect(reply.available).toBe(false);
    expect(reply.text).toMatch(/GEMINI_API_KEY/);
  });

  it("falls back to a deterministic portfolio narrative derived from real allocation data", async () => {
    const { getAIProvider } = await import("@/lib/integrations/ai-provider");
    const result = await getAIProvider().generatePortfolioNarrative({
      baseCurrency: "USD",
      holdings: [{ symbol: "BTC", assetType: "Crypto", quantity: 1, marketValueUsd: 64000, unrealizedPnL: 1000 }],
      allocation: [{ symbol: "BTC", percent: 100 }],
      concentration: { symbol: "BTC", percent: 100 },
      riskDistribution: { low: 1, moderate: 0, high: 0 },
    });

    expect(result.available).toBe(false);
    expect(result.narrative!.summary).toContain("1 position");
    expect(result.narrative!.concentrationWarning).toContain("BTC");
    expect(result.narrative!.concentrationWarning).toContain("100.0%");
  });
});
