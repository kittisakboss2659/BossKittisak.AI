import "server-only";
import { aiHealthTracker } from "@/lib/ai/health";

const GEMINI_MODEL = "gemini-2.5-flash";
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
const REQUEST_TIMEOUT_MS = 15_000;
const MAX_RETRIES = 2;
const BASE_BACKOFF_MS = 500;

export type GeminiContentPart = { role: "user" | "model"; parts: [{ text: string }] };

export class GeminiError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
  ) {
    super(message);
    this.name = "GeminiError";
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Low-level Gemini 2.5 Flash call: structured JSON output via
 * responseSchema, bounded retry with exponential backoff on 429/5xx, and a
 * hard request timeout. Throws GeminiError on exhausted retries or a
 * non-retryable failure — callers (lib/integrations/ai-provider.ts) are
 * responsible for catching this and falling back to a deterministic result,
 * never fabricating a substitute AI response. */
export async function callGeminiJson<T>(params: {
  apiKey: string;
  systemInstruction: string;
  contents: GeminiContentPart[];
  responseSchema: Record<string, unknown>;
}): Promise<T> {
  const { apiKey, systemInstruction, contents, responseSchema } = params;
  let lastError: unknown;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents,
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema,
            temperature: 0.4,
          },
        }),
      });

      if (response.status === 429 || response.status >= 500) {
        const retryAfter = response.headers.get("retry-after");
        const waitMs = retryAfter ? Number(retryAfter) * 1000 : BASE_BACKOFF_MS * 2 ** attempt;
        lastError = new GeminiError(`Gemini returned ${response.status}`, true);
        if (attempt < MAX_RETRIES) {
          await sleep(waitMs);
          continue;
        }
        throw lastError;
      }

      if (!response.ok) {
        const body = await response.text().catch(() => "");
        throw new GeminiError(`Gemini request failed: ${response.status} ${body.slice(0, 200)}`, false);
      }

      const payload = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        usageMetadata?: { totalTokenCount?: number };
      };
      const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new GeminiError("Gemini returned no content", false);

      const parsed = JSON.parse(text) as T;
      aiHealthTracker.recordSuccess(`Gemini call succeeded (attempt ${attempt + 1})`, payload.usageMetadata?.totalTokenCount);
      return parsed;
    } catch (error) {
      lastError = error;
      if (error instanceof DOMException && error.name === "AbortError") {
        lastError = new GeminiError("Gemini request timed out", true);
        if (attempt < MAX_RETRIES) {
          await sleep(BASE_BACKOFF_MS * 2 ** attempt);
          continue;
        }
      }
      if (error instanceof GeminiError && error.retryable && attempt < MAX_RETRIES) {
        await sleep(BASE_BACKOFF_MS * 2 ** attempt);
        continue;
      }
      break;
    } finally {
      clearTimeout(timeout);
    }
  }

  const message = lastError instanceof Error ? lastError.message : "Unknown Gemini error";
  aiHealthTracker.recordError(message);
  throw lastError instanceof Error ? lastError : new GeminiError(message, false);
}
