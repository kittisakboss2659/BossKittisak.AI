import { describe, expect, it } from "vitest";
import { rateLimiter, clientIpFrom } from "@/lib/rate-limit";

describe("rateLimiter", () => {
  it("allows requests up to the limit within the window", () => {
    const key = `test-${Math.random()}`;
    for (let i = 0; i < 5; i++) {
      const result = rateLimiter.check(key, 5, 60_000);
      expect(result.allowed).toBe(true);
    }
  });

  it("blocks requests once the limit is exceeded", () => {
    const key = `test-${Math.random()}`;
    for (let i = 0; i < 3; i++) rateLimiter.check(key, 3, 60_000);
    const result = rateLimiter.check(key, 3, 60_000);
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
  });

  it("resets the count once the window elapses", async () => {
    const key = `test-${Math.random()}`;
    rateLimiter.check(key, 1, 10);
    expect(rateLimiter.check(key, 1, 10).allowed).toBe(false);

    await new Promise((resolve) => setTimeout(resolve, 15));
    expect(rateLimiter.check(key, 1, 10).allowed).toBe(true);
  });

  it("tracks separate buckets per key", () => {
    const keyA = `a-${Math.random()}`;
    const keyB = `b-${Math.random()}`;
    rateLimiter.check(keyA, 1, 60_000);
    expect(rateLimiter.check(keyA, 1, 60_000).allowed).toBe(false);
    expect(rateLimiter.check(keyB, 1, 60_000).allowed).toBe(true);
  });
});

describe("clientIpFrom", () => {
  it("prefers the first x-forwarded-for entry", () => {
    const request = new Request("https://example.com", { headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" } });
    expect(clientIpFrom(request)).toBe("1.2.3.4");
  });

  it("falls back to x-real-ip when x-forwarded-for is absent", () => {
    const request = new Request("https://example.com", { headers: { "x-real-ip": "9.9.9.9" } });
    expect(clientIpFrom(request)).toBe("9.9.9.9");
  });

  it("falls back to 'unknown' when neither header is present", () => {
    const request = new Request("https://example.com");
    expect(clientIpFrom(request)).toBe("unknown");
  });
});
