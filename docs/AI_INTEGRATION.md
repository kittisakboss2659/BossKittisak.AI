# AI Integration (Google Gemini)

Default model: `gemini-3.5-flash` (current stable/GA low-latency model as of this writing), overridable via the `GEMINI_MODEL` env var without a redeploy — see `lib/ai/gemini-client.ts`. Google periodically retires older model IDs for new API keys/projects (this happened to `gemini-2.5-flash` in production), so the model is deliberately not hardcoded-only.

## Architecture

```
lib/ai/
  types.ts             Shared types: AIProvider interface, request/result shapes
  gemini-client.ts      Wraps the official @google/genai SDK: retry, timeout, rate-limit backoff, JSON output
  prompt-builder.ts      Pure functions building the prompt text sent to Gemini
  context-builder.ts    Chat-only: detects real asset mentions, fetches live grounding data
  cache.ts              In-memory TTL cache for AI responses
  health.ts             In-memory request/error/token counters for the admin dashboard
  news-intelligence.ts  Summarizes real news articles + sentiment (dormant until NEWS_API_KEY is set)

lib/integrations/ai-provider.ts   Single factory (getAIProvider()) — GeminiProvider or
                                    the deterministic-fallback UnavailableAIProvider
```

Every caller (`lib/asset-analysis.ts`, `app/api/ai-chat/route.ts`,
`lib/portfolio-summary.ts`) calls `getAIProvider()` and never branches on
which concrete provider it got — the fallback provider implements the exact
same interface and returns a real, deterministic result instead of a
generated one.

## No-fabrication guarantee

1. **Grounding only.** Every prompt (`lib/ai/prompt-builder.ts`) opens with an
   explicit instruction: only use the supplied data, never invent prices,
   headlines, or statistics. Context passed to the model
   (`buildAssetContext`, `buildChatGroundingData`) is built exclusively from
   live fetches or already-computed deterministic values — nothing is
   templated or guessed before it reaches the prompt.
2. **Structured output.** Every Gemini call uses `responseSchema` (Gemini's
   structured-JSON-output mode) plus a Zod schema on the way back in
   (`lib/integrations/ai-provider.ts`) — a malformed or off-schema response
   throws and falls through to the deterministic fallback rather than being
   passed through as-is.
3. **Deterministic fallback, not a fabricated one.** When Gemini is
   unconfigured, times out, or fails after retries, every code path returns a
   narrative built from the same real numbers already shown elsewhere in the
   UI (Boss Score, confidence, risk, allocation percentages) — see
   `buildDeterministicAssetNarrative` / `buildDeterministicPortfolioNarrative`
   in `lib/integrations/ai-provider.ts`. It is never a canned phrase
   unrelated to the actual asset or portfolio.

## Reliability (Phase 1 requirements)

- **SDK:** the official `@google/genai` package (not a raw REST call) — `client.models.generateContent()` with `responseSchema`/`responseMimeType` for structured JSON output.
- **Retry:** up to 2 retries with exponential backoff on HTTP 429/5xx, detected via the SDK's own `ApiError.status`, and on a client-side timeout (`lib/ai/gemini-client.ts`).
- **Timeout:** 15s hard timeout per request, enforced both via the SDK's `httpOptions.timeout` and a matching `AbortController`.
- **Rate-limit handling (upstream):** exponential backoff on any `ApiError` with `status === 429` or `>= 500`.
- **Rate-limit handling (this app's own public endpoints):** `/api/ai-chat`
  is unauthenticated and calls a metered external API, so it's independently
  rate-limited per caller (10 requests/60s, keyed by user ID when signed in
  or IP otherwise — `lib/rate-limit.ts`). This is a single-instance,
  in-memory limiter; a multi-instance deployment should add an edge/WAF-level
  limiter in front of it too.
- **JSON output:** `generationConfig.responseMimeType: "application/json"` +
  `responseSchema` on every call.
- **Cache:** in-memory TTL cache (5 minutes for narratives/chat, 10 minutes
  for news summaries), keyed by a hash of the full request — cuts duplicate
  Gemini calls when multiple users view the same asset or ask the same
  question within the window. Single-instance only; does not survive a
  restart or coordinate across instances.

## Conversation history

Boss AI Chat keeps history client-side only (React state in
`components/ai-chat/ai-chat-page.tsx`, last 10 turns sent back to the API on
each request). There is no persistent chat-history table — adding one would
require a new migration and was intentionally out of scope for this pass to
avoid unbounded schema growth; if persistent history is wanted later, add a
`chat_messages` table (RLS-scoped to `user_id`, same pattern as
`alert_rules`) and swap the client-only state for a fetch-on-load pattern.

## Admin visibility

`/admin/ai-settings` (super_admin only) shows: whether `GEMINI_API_KEY` is
set, real request/error counts, real token usage (from Gemini's own
`usageMetadata.totalTokenCount`), cache size/hit/miss counts, and the most
recent 20 log entries — all sourced from `lib/ai/health.ts`, which is an
in-memory counter reset on every process restart. Nothing on this page is
estimated or fabricated; a fresh deploy shows zeroes until real requests
happen.

## Testing

Pure, deterministic pieces are unit-tested without any network access
(`tests/unit/prompt-builder.test.ts`, `ai-cache.test.ts`, `rate-limit.test.ts`,
`ai-provider-fallback.test.ts`) — the fallback tests assert that the
deterministic narrative actually contains the real input numbers, not a
generic string. `tests/e2e/ai-chat.spec.ts` exercises the real HTTP path end
to end and asserts the honest "GEMINI_API_KEY not configured" message appears
when no key is set, plus validation (400 on empty message) and the rate
limit (429 after repeated requests).
