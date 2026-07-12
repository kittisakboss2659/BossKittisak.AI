import "server-only";
import { GoogleGenAI, ApiError, type Schema } from "@google/genai";
import { aiHealthTracker } from "@/lib/ai/health";
import { logger } from "@/lib/logger";

// Default model, overridable via GEMINI_MODEL without a code deploy — Google
// periodically retires older model IDs for new projects/API keys (e.g.
// gemini-2.5-flash returning "no longer available to new users" as of this
// writing), so a hardcoded-only constant meant every retirement required a
// redeploy. gemini-3.5-flash is the current stable/GA low-latency model.
export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash";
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

let cachedClient: { key: string; client: GoogleGenAI } | null = null;

/** One client instance per API key, reused across calls in the same process
 * (the SDK recommends this over constructing a new client per request). */
function getClient(apiKey: string): GoogleGenAI {
  if (!cachedClient || cachedClient.key !== apiKey) {
    cachedClient = { key: apiKey, client: new GoogleGenAI({ apiKey }) };
  }
  return cachedClient.client;
}

/** Low-level Gemini 2.5 Flash call via the official `@google/genai` SDK:
 * structured JSON output via `responseSchema` (typed as the SDK's real
 * `Schema`, not a loose object — a mismatched shape here is a 400 from
 * Google on every call, which is exactly what caused this feature to be
 * completely broken in production despite a valid API key), bounded retry
 * with exponential backoff on HTTP 429/5xx (via the SDK's own
 * `ApiError.status`) and on a client-side timeout, and a hard request
 * timeout enforced both by the SDK's `httpOptions.timeout` and a matching
 * `AbortController`. Every failure is logged via `lib/logger.ts` (so it's
 * visible in Vercel's function logs / any log drain), then thrown — callers
 * (lib/integrations/ai-provider.ts) are responsible for catching this and
 * falling back to a deterministic result, never fabricating a substitute AI
 * response. */
export async function callGeminiJson<T>(params: {
  apiKey: string;
  systemInstruction: string;
  contents: GeminiContentPart[];
  responseSchema: Schema;
}): Promise<T> {
  const { apiKey, systemInstruction, contents, responseSchema } = params;
  const client = getClient(apiKey);
  let lastError: unknown;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await client.models.generateContent({
        model: GEMINI_MODEL,
        contents,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema,
          temperature: 0.4,
          abortSignal: controller.signal,
          httpOptions: { timeout: REQUEST_TIMEOUT_MS },
        },
      });

      const text = response.text;
      if (!text) throw new GeminiError("Gemini returned no content", false);

      const parsed = JSON.parse(text) as T;
      aiHealthTracker.recordSuccess(`Gemini call succeeded (attempt ${attempt + 1})`, response.usageMetadata?.totalTokenCount);
      return parsed;
    } catch (error) {
      lastError = error;

      if (error instanceof DOMException && error.name === "AbortError") {
        lastError = new GeminiError("Gemini request timed out", true);
        if (attempt < MAX_RETRIES) {
          await sleep(BASE_BACKOFF_MS * 2 ** attempt);
          continue;
        }
        break;
      }

      if (error instanceof ApiError) {
        const retryable = error.status === 429 || error.status >= 500;
        lastError = new GeminiError(`Gemini returned ${error.status}: ${error.message}`, retryable);
        if (retryable && attempt < MAX_RETRIES) {
          await sleep(BASE_BACKOFF_MS * 2 ** attempt);
          continue;
        }
        break;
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
  logger.error("Gemini call failed after retries", { message, attempts: MAX_RETRIES + 1 });
  throw lastError instanceof Error ? lastError : new GeminiError(message, false);
}
