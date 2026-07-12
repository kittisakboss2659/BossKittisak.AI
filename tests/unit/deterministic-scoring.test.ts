import { describe, expect, it } from "vitest";
import {
  computeAiScore,
  computeBossScore,
  computeConfidence,
  computeMomentum,
  computeRisk,
  ema,
  macdSignal,
  riskLabel,
  rsi,
  buildReasons,
  BOSS_SCORE_VERSION,
} from "@/lib/deterministic-scoring";

describe("computeRisk / riskLabel", () => {
  it("is bounded between 10 and 100", () => {
    expect(computeRisk(0)).toBeGreaterThanOrEqual(10);
    expect(computeRisk(1000)).toBeLessThanOrEqual(100);
  });

  it("labels thresholds correctly", () => {
    expect(riskLabel(10)).toBe("Low");
    expect(riskLabel(39)).toBe("Low");
    expect(riskLabel(40)).toBe("Moderate");
    expect(riskLabel(69)).toBe("Moderate");
    expect(riskLabel(70)).toBe("High");
    expect(riskLabel(100)).toBe("High");
  });

  it("is a pure function: identical input produces identical output", () => {
    expect(computeRisk(3.2)).toBe(computeRisk(3.2));
  });
});

describe("computeAiScore", () => {
  it("is bounded between 50 and 100", () => {
    expect(computeAiScore(0)).toBeGreaterThanOrEqual(50);
    expect(computeAiScore(1000)).toBeLessThanOrEqual(100);
  });

  it("applies a category bonus", () => {
    expect(computeAiScore(1, 5)).toBeGreaterThanOrEqual(computeAiScore(1, 0));
  });
});

describe("computeConfidence", () => {
  it("returns a flat baseline when market cap is missing", () => {
    expect(computeConfidence(1000, 0)).toBe(55);
  });

  it("increases with turnover", () => {
    const low = computeConfidence(1_000, 1_000_000);
    const high = computeConfidence(500_000, 1_000_000);
    expect(high).toBeGreaterThan(low);
  });
});

describe("computeMomentum", () => {
  it("is bounded between 5 and 100", () => {
    expect(computeMomentum(-1000)).toBeGreaterThanOrEqual(5);
    expect(computeMomentum(1000)).toBeLessThanOrEqual(100);
  });
});

describe("rsi", () => {
  it("returns null when there isn't enough history", () => {
    expect(rsi([1, 2, 3], 14)).toBeNull();
  });

  it("returns 100 for a strictly increasing series (no losses)", () => {
    const values = Array.from({ length: 20 }, (_, i) => 100 + i);
    expect(rsi(values, 14)).toBe(100);
  });

  it("returns 0 for a strictly decreasing series (no gains)", () => {
    const values = Array.from({ length: 20 }, (_, i) => 100 - i);
    expect(rsi(values, 14)).toBe(0);
  });

  it("returns 50 (neutral) for a perfectly flat series", () => {
    const values = Array.from({ length: 20 }, () => 100);
    expect(rsi(values, 14)).toBe(50);
  });
});

describe("ema", () => {
  it("returns null for an empty series", () => {
    expect(ema([], 12)).toBeNull();
  });
});

describe("macdSignal", () => {
  it("returns null for an empty series", () => {
    expect(macdSignal([])).toBeNull();
  });

  it("reads Bullish when short-term EMA is above long-term EMA", () => {
    const rising = Array.from({ length: 40 }, (_, i) => 100 + i * 2);
    expect(macdSignal(rising)).toBe("Bullish");
  });
});

describe("buildReasons", () => {
  it("never returns an empty list", () => {
    expect(buildReasons({ changePct: 0, volume: 0, marketCap: 0 }).length).toBeGreaterThan(0);
  });

  it("flags strong momentum for a large positive change", () => {
    expect(buildReasons({ changePct: 5, volume: 0, marketCap: 0 })).toContain("Strong 24h price momentum");
  });
});

describe("computeBossScore", () => {
  it("stamps the current methodology version", () => {
    const result = computeBossScore({ changePct: 1, volume: 1000, marketCap: 100_000, category: "Crypto" });
    expect(result.methodologyVersion).toBe(BOSS_SCORE_VERSION);
  });

  it("is deterministic for identical inputs (ignoring computedAt)", () => {
    const input = { changePct: 2.5, volume: 5000, marketCap: 200_000, category: "US Stock" };
    const a = computeBossScore(input);
    const b = computeBossScore(input);
    expect(a.score).toBe(b.score);
    expect(a.confidence).toBe(b.confidence);
    expect(a.risk).toBe(b.risk);
    expect(a.components).toEqual(b.components);
  });

  it("marks dataQuality as partial when no price series is provided", () => {
    const result = computeBossScore({ changePct: 1, volume: 1000, marketCap: 100_000, category: "Crypto" });
    expect(result.components.dataQuality).toBe("partial");
  });

  it("marks dataQuality as full and reduces confidence less when a real series is provided", () => {
    const closes = Array.from({ length: 30 }, (_, i) => 100 + i);
    const result = computeBossScore({ changePct: 1, volume: 1000, marketCap: 100_000, category: "Crypto", series: { closes, volumes: [] } });
    expect(result.components.dataQuality).toBe("full");
  });

  it("gives partial data strictly lower or equal confidence than full data, all else equal", () => {
    const closes = Array.from({ length: 30 }, () => 100);
    const partial = computeBossScore({ changePct: 1, volume: 1000, marketCap: 100_000, category: "Crypto" });
    const full = computeBossScore({ changePct: 1, volume: 1000, marketCap: 100_000, category: "Crypto", series: { closes, volumes: [] } });
    expect(partial.confidence).toBeLessThanOrEqual(full.confidence);
  });
});
