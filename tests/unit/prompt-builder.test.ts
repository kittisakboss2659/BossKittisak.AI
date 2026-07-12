import { describe, expect, it } from "vitest";
import { buildAssetContext, buildAssetAnalysisPrompt, buildChatPrompt, buildPortfolioAdvisorPrompt } from "@/lib/ai/prompt-builder";
import type { AssetAnalysisContext, ChatContext, PortfolioAdvisorContext } from "@/lib/ai/types";

const assetContext: AssetAnalysisContext = {
  symbol: "BTC",
  name: "Bitcoin",
  category: "Crypto",
  currentPrice: "$64,000",
  changePct: 2.5,
  bossScore: 72,
  confidence: 61,
  risk: 40,
  riskLabel: "Moderate",
  indicators: [{ label: "RSI", value: "65" }],
  supports: { s1: "$62,000", s2: "$60,000" },
  resistances: { r1: "$66,000", r2: "$68,000" },
};

describe("buildAssetContext", () => {
  it("serializes only the real supplied values, never inventing figures", () => {
    const text = buildAssetContext(assetContext);
    expect(text).toContain("BTC");
    expect(text).toContain("Bitcoin");
    expect(text).toContain("64,000".replace(",", ",")); // literal price passed through unchanged
    expect(text).toContain("2.50%");
    expect(text).toContain("72");
    expect(text).toContain("RSI: 65");
  });
});

describe("buildAssetAnalysisPrompt", () => {
  it("includes the grounding/no-fabrication instruction and the real context", () => {
    const prompt = buildAssetAnalysisPrompt(assetContext);
    expect(prompt).toMatch(/never invent/i);
    expect(prompt).toContain("Bitcoin");
    expect(prompt).toContain("do not recompute or contradict");
  });
});

describe("buildChatPrompt", () => {
  it("includes the user's message and grounding data verbatim", () => {
    const ctx: ChatContext = { message: "How is BTC doing?", history: [], groundingData: "BTC: price 64000, 24h change 2.5%" };
    const prompt = buildChatPrompt(ctx);
    expect(prompt).toContain("How is BTC doing?");
    expect(prompt).toContain("BTC: price 64000");
    expect(prompt).toMatch(/never invent/i);
  });

  it("shows an explicit no-data message when groundingData is empty, rather than omitting context silently", () => {
    const ctx: ChatContext = { message: "hello", history: [], groundingData: "" };
    const prompt = buildChatPrompt(ctx);
    expect(prompt).toContain("no specific market/portfolio data was fetched");
  });
});

describe("buildPortfolioAdvisorPrompt", () => {
  it("lists every real holding and allocation percentage supplied", () => {
    const ctx: PortfolioAdvisorContext = {
      baseCurrency: "USD",
      holdings: [{ symbol: "BTC", assetType: "Crypto", quantity: 0.5, marketValueUsd: 32000, unrealizedPnL: 1000 }],
      allocation: [{ symbol: "BTC", percent: 100 }],
      concentration: { symbol: "BTC", percent: 100 },
      riskDistribution: { low: 1, moderate: 0, high: 0 },
    };
    const prompt = buildPortfolioAdvisorPrompt(ctx);
    expect(prompt).toContain("BTC (Crypto): qty 0.5");
    expect(prompt).toContain("BTC: 100.0%");
    expect(prompt).toContain("Largest concentration: BTC at 100.0%");
    expect(prompt).toMatch(/never give explicit buy\/sell instructions/i);
  });

  it("states plainly when no concentration data is available, rather than guessing", () => {
    const ctx: PortfolioAdvisorContext = {
      baseCurrency: "USD",
      holdings: [],
      allocation: [],
      concentration: null,
      riskDistribution: { low: 0, moderate: 0, high: 0 },
    };
    const prompt = buildPortfolioAdvisorPrompt(ctx);
    expect(prompt).toContain("No single-asset concentration data available.");
  });
});
