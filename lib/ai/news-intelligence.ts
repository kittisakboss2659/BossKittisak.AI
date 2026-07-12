import "server-only";
import { z } from "zod";
import { Type, type Schema } from "@google/genai";
import { callGeminiJson } from "@/lib/ai/gemini-client";
import { aiResponseCache, hashKey } from "@/lib/ai/cache";
import { logger } from "@/lib/logger";
import type { NewsArticle } from "@/lib/integrations/news-provider";

const CACHE_TTL_MS = 10 * 60_000;

export type NewsSentiment = "bullish" | "bearish" | "neutral";

export type NewsIntelligenceResult = {
  summary: string;
  sentiment: NewsSentiment;
  relatedSymbols: string[];
};

const schema = z.object({
  summary: z.string(),
  sentiment: z.enum(["bullish", "bearish", "neutral"]),
  relatedSymbols: z.array(z.string()),
});

const GEMINI_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    sentiment: { type: Type.STRING, enum: ["bullish", "bearish", "neutral"] },
    relatedSymbols: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: ["summary", "sentiment", "relatedSymbols"],
};

/** Summarizes real, already-fetched news articles and classifies sentiment.
 * Only ever called with articles that actually came back from a configured
 * NewsProvider — never invents articles or a sentiment reading when there is
 * no real news to summarize. Returns null (not a fabricated summary) if the
 * AI provider is unavailable or the call fails. */
export async function summarizeNewsWithSentiment(symbol: string, articles: NewsArticle[], apiKey: string): Promise<NewsIntelligenceResult | null> {
  if (articles.length === 0) return null;

  const cacheKey = hashKey(["news-intel", symbol, articles.map((a) => a.title)]);
  const cached = aiResponseCache.get(cacheKey) as NewsIntelligenceResult | undefined;
  if (cached) return cached;

  const articleText = articles.map((a, i) => `${i + 1}. ${a.title} (${a.source}, ${a.publishedAt})`).join("\n");

  try {
    const raw = await callGeminiJson<unknown>({
      apiKey,
      systemInstruction: "You summarize real news headlines and classify sentiment. Only use the headlines given — never invent a headline. Respond only with the requested JSON.",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Symbol: ${symbol}\nReal headlines:\n${articleText}\n\nProduce a 2-3 sentence summary, an overall sentiment (bullish/bearish/neutral), and a list of any other asset symbols these headlines reference.`,
            },
          ],
        },
      ],
      responseSchema: GEMINI_SCHEMA,
    });
    const result = schema.parse(raw);
    aiResponseCache.set(cacheKey, result, CACHE_TTL_MS);
    return result;
  } catch (error) {
    logger.error("News summarization failed", { symbol, message: error instanceof Error ? error.message : "Unknown error" });
    return null;
  }
}
