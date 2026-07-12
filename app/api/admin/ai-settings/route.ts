import { NextResponse } from "next/server";
import { requireSuperAdminApi } from "@/lib/auth/rbac";
import { isAIConfigured } from "@/lib/integrations/ai-provider";
import { aiHealthTracker } from "@/lib/ai/health";
import { aiResponseCache } from "@/lib/ai/cache";
import { GEMINI_MODEL } from "@/lib/ai/gemini-client";

/** Real, in-process telemetry only — no fabricated usage figures. Counters
 * reset on every deploy/restart (see lib/ai/health.ts); this is an
 * operational snapshot, not a durable audit log. */
export async function GET() {
  const guard = await requireSuperAdminApi();
  if ("error" in guard) return guard.error;

  const health = aiHealthTracker.snapshot();
  const cacheStats = aiResponseCache.stats;

  return NextResponse.json(
    {
      configured: isAIConfigured(),
      provider: GEMINI_MODEL,
      health,
      cache: {
        size: aiResponseCache.size,
        hits: cacheStats.hits,
        misses: cacheStats.misses,
      },
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
