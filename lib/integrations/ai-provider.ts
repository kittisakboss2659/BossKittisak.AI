import "server-only";
import { z } from "zod";
import { Type, type Schema } from "@google/genai";
import { callGeminiJson, GeminiError } from "@/lib/ai/gemini-client";
import { buildAssetAnalysisPrompt, buildChatPrompt, buildPortfolioAdvisorPrompt } from "@/lib/ai/prompt-builder";
import { aiResponseCache, hashKey } from "@/lib/ai/cache";
import { aiHealthTracker } from "@/lib/ai/health";
import { logger } from "@/lib/logger";
import type {
  AIProvider,
  AssetAnalysisContext,
  AssetNarrative,
  ChatContext,
  ChatReply,
  PortfolioAdvisorContext,
  PortfolioNarrative,
} from "@/lib/ai/types";

const CACHE_TTL_MS = 5 * 60_000;

const assetNarrativeSchema = z.object({
  summary: z.string(),
  bullCase: z.array(z.string()),
  bearCase: z.array(z.string()),
  risks: z.array(z.string()),
  catalysts: z.array(z.string()),
  recommendation: z.string(),
  confidence: z.number().min(0).max(100),
  reasoning: z.string(),
});

const portfolioNarrativeSchema = z.object({
  summary: z.string(),
  diversification: z.string(),
  concentrationWarning: z.string().nullable(),
  rebalancingSuggestions: z.array(z.string()),
  reasoning: z.string(),
});

// `Schema.type` requires the SDK's `Type` enum ("OBJECT", "STRING", ...),
// NOT lowercase JSON-Schema-style strings — Gemini's API rejects the whole
// request with a 400 if this doesn't match, which is what silently broke
// every AI Chat / narrative call in production (see lib/ai/gemini-client.ts).
export const GEMINI_ASSET_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    bullCase: { type: Type.ARRAY, items: { type: Type.STRING } },
    bearCase: { type: Type.ARRAY, items: { type: Type.STRING } },
    risks: { type: Type.ARRAY, items: { type: Type.STRING } },
    catalysts: { type: Type.ARRAY, items: { type: Type.STRING } },
    recommendation: { type: Type.STRING },
    confidence: { type: Type.NUMBER },
    reasoning: { type: Type.STRING },
  },
  required: ["summary", "bullCase", "bearCase", "risks", "catalysts", "recommendation", "confidence", "reasoning"],
};

export const GEMINI_PORTFOLIO_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    diversification: { type: Type.STRING },
    concentrationWarning: { type: Type.STRING, nullable: true },
    rebalancingSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
    reasoning: { type: Type.STRING },
  },
  required: ["summary", "diversification", "concentrationWarning", "rebalancingSuggestions", "reasoning"],
};

export const GEMINI_CHAT_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: { reply: { type: Type.STRING } },
  required: ["reply"],
};

/** Deterministic, honest fallback used whenever Gemini is unconfigured or a
 * live call fails. Built entirely from the same real numbers already
 * displayed elsewhere in the app (Boss Score, risk, indicators) — never a
 * fabricated narrative dressed up as AI output. */
function buildDeterministicAssetNarrative(ctx: AssetAnalysisContext): AssetNarrative {
  const direction = ctx.changePct >= 0 ? "positive" : "negative";
  return {
    summary: `${ctx.name} (${ctx.symbol}) shows a deterministic Boss Score of ${ctx.bossScore}/100 with ${ctx.confidence}% confidence and ${ctx.riskLabel.toLowerCase()} risk. 24h change is ${direction} at ${ctx.changePct.toFixed(2)}%.`,
    bullCase: ctx.changePct >= 0 ? [`24h price change is positive at ${ctx.changePct.toFixed(2)}%.`] : [],
    bearCase: ctx.changePct < 0 ? [`24h price change is negative at ${ctx.changePct.toFixed(2)}%.`] : [],
    risks: [`Risk score is ${ctx.risk}/100 (${ctx.riskLabel}).`],
    catalysts: [],
    recommendation: "Deterministic data only — no AI narrative available.",
    confidence: ctx.confidence,
    reasoning: "Generated directly from the deterministic Boss Score engine because AI analysis is unavailable; no generative model was consulted.",
  };
}

function buildDeterministicPortfolioNarrative(ctx: PortfolioAdvisorContext): PortfolioNarrative {
  return {
    summary: `Portfolio holds ${ctx.holdings.length} position(s) across ${new Set(ctx.holdings.map((h) => h.assetType)).size} asset type(s).`,
    diversification: ctx.allocation.length > 1 ? `Allocation is spread across ${ctx.allocation.length} symbols.` : "Portfolio is concentrated in a single symbol.",
    concentrationWarning: ctx.concentration && ctx.concentration.percent > 40 ? `${ctx.concentration.symbol} represents ${ctx.concentration.percent.toFixed(1)}% of the portfolio.` : null,
    rebalancingSuggestions: [],
    reasoning: "Generated directly from computed allocation/risk data because AI analysis is unavailable; no generative model was consulted.",
  };
}

class GeminiProvider implements AIProvider {
  readonly id = "gemini";

  constructor(private readonly apiKey: string) {}

  isConfigured(): boolean {
    return true;
  }

  async generateAssetNarrative(context: AssetAnalysisContext) {
    const cacheKey = hashKey(["asset", context]);
    const cached = aiResponseCache.get(cacheKey) as AssetNarrative | undefined;
    if (cached) return { narrative: cached, available: true, provider: this.id };

    try {
      const raw = await callGeminiJson<unknown>({
        apiKey: this.apiKey,
        systemInstruction: "You are Boss AI, a disciplined, data-grounded investment analysis assistant. Respond only with the requested JSON.",
        contents: [{ role: "user", parts: [{ text: buildAssetAnalysisPrompt(context) }] }],
        responseSchema: GEMINI_ASSET_SCHEMA,
      });
      const narrative = assetNarrativeSchema.parse(raw);
      aiResponseCache.set(cacheKey, narrative, CACHE_TTL_MS);
      return { narrative, available: true, provider: this.id };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown Gemini error";
      logger.error("Asset narrative generation failed, using deterministic fallback", { symbol: context.symbol, message });
      return { narrative: buildDeterministicAssetNarrative(context), available: false, provider: "deterministic-fallback", error: message };
    }
  }

  async chat(context: ChatContext): Promise<ChatReply> {
    const cacheKey = hashKey(["chat", context]);
    const cached = aiResponseCache.get(cacheKey) as string | undefined;
    if (cached) return { text: cached, available: true, provider: this.id };

    try {
      const raw = await callGeminiJson<{ reply: string }>({
        apiKey: this.apiKey,
        systemInstruction: "You are Boss AI, an investment-intelligence chat assistant. Respond only with the requested JSON.",
        contents: [
          ...context.history.map((turn) => ({ role: turn.role, parts: [{ text: turn.text }] as [{ text: string }] })),
          { role: "user" as const, parts: [{ text: buildChatPrompt(context) }] },
        ],
        responseSchema: GEMINI_CHAT_SCHEMA,
      });
      const reply = z.object({ reply: z.string() }).parse(raw).reply;
      aiResponseCache.set(cacheKey, reply, CACHE_TTL_MS);
      return { text: reply, available: true, provider: this.id };
    } catch (error) {
      const message = error instanceof GeminiError || error instanceof Error ? error.message : "Unknown Gemini error";
      aiHealthTracker.recordError(message);
      logger.error("Boss AI Chat call failed, returning unavailable message", { message });
      return {
        text: "Boss AI Chat is temporarily unavailable (the AI provider could not be reached). Please try again shortly — no answer was generated.",
        available: false,
        provider: "unavailable",
      };
    }
  }

  async generatePortfolioNarrative(context: PortfolioAdvisorContext) {
    const cacheKey = hashKey(["portfolio", context]);
    const cached = aiResponseCache.get(cacheKey) as PortfolioNarrative | undefined;
    if (cached) return { narrative: cached, available: true, provider: this.id };

    try {
      const raw = await callGeminiJson<unknown>({
        apiKey: this.apiKey,
        systemInstruction: "You are Boss AI's portfolio advisor. Respond only with the requested JSON.",
        contents: [{ role: "user", parts: [{ text: buildPortfolioAdvisorPrompt(context) }] }],
        responseSchema: GEMINI_PORTFOLIO_SCHEMA,
      });
      const narrative = portfolioNarrativeSchema.parse(raw);
      aiResponseCache.set(cacheKey, narrative, CACHE_TTL_MS);
      return { narrative, available: true, provider: this.id };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown Gemini error";
      logger.error("Portfolio narrative generation failed, using deterministic fallback", { message });
      return { narrative: buildDeterministicPortfolioNarrative(context), available: false, provider: "deterministic-fallback", error: message };
    }
  }
}

/** Active provider while GEMINI_API_KEY is unset. Never invents AI-authored
 * text — falls back to the deterministic Boss Score engine's own real
 * numbers instead of a fabricated narrative. */
class UnavailableAIProvider implements AIProvider {
  readonly id = "unavailable";

  isConfigured(): boolean {
    return false;
  }

  async generateAssetNarrative(context: AssetAnalysisContext) {
    return { narrative: buildDeterministicAssetNarrative(context), available: false, provider: "deterministic-fallback", error: "GEMINI_API_KEY is not configured." };
  }

  async chat(): Promise<ChatReply> {
    return {
      text: "Boss AI Chat requires GEMINI_API_KEY to be configured. This deployment does not have it set, so no AI response can be generated.",
      available: false,
      provider: this.id,
    };
  }

  async generatePortfolioNarrative(context: PortfolioAdvisorContext) {
    return { narrative: buildDeterministicPortfolioNarrative(context), available: false, provider: "deterministic-fallback", error: "GEMINI_API_KEY is not configured." };
  }
}

export function isAIConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

/** Backwards-compatible alias — kept for the admin integrations registry,
 * which historically named this check isAIAnalysisConfigured(). */
export const isAIAnalysisConfigured = isAIConfigured;

let cachedProvider: AIProvider | null = null;

/** Single factory call site. Every caller of getAIProvider() gets either the
 * real Gemini-backed provider or the deterministic-fallback provider — no
 * caller branches on which one it got. */
export function getAIProvider(): AIProvider {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return new UnavailableAIProvider();
  if (!cachedProvider || cachedProvider.id !== "gemini") cachedProvider = new GeminiProvider(apiKey);
  return cachedProvider;
}
