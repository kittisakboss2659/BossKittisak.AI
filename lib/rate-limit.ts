import "server-only";

type Bucket = { count: number; windowStart: number };

/** Minimal in-memory sliding-window rate limiter. Single-instance only (does
 * not coordinate across multiple server instances) — adequate as a first
 * line of defense against casual abuse of endpoints that call a metered
 * external API (Gemini), not a substitute for an edge/WAF-level limiter in a
 * multi-instance production deployment. See docs/AI_INTEGRATION.md. */
class RateLimiter {
  private buckets = new Map<string, Bucket>();

  check(key: string, limit: number, windowMs: number): { allowed: boolean; remaining: number } {
    const now = Date.now();
    const bucket = this.buckets.get(key);

    if (!bucket || now - bucket.windowStart >= windowMs) {
      this.buckets.set(key, { count: 1, windowStart: now });
      return { allowed: true, remaining: limit - 1 };
    }

    if (bucket.count >= limit) {
      return { allowed: false, remaining: 0 };
    }

    bucket.count += 1;
    return { allowed: true, remaining: limit - bucket.count };
  }
}

export const rateLimiter = new RateLimiter();

export function clientIpFrom(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}
