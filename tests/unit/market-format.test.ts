import { describe, expect, it } from "vitest";
import { formatCurrency, formatPrice } from "@/lib/market-format";

describe("formatPrice", () => {
  it("formats sub-dollar prices with 6 decimals", () => {
    expect(formatPrice(0.0000124)).toBe("$0.000012");
  });

  it("formats prices between 1 and 1000 with 2 decimals", () => {
    expect(formatPrice(63.5)).toBe("$63.50");
  });

  it("formats prices at or above 1000 with no decimals and thousands separators", () => {
    expect(formatPrice(63927)).toBe("$63,927");
  });
});

describe("formatCurrency", () => {
  it("returns an em dash for zero or negative values (never fabricates a number)", () => {
    expect(formatCurrency(0)).toBe("—");
    expect(formatCurrency(-5)).toBe("—");
  });

  it("formats trillions/billions/millions with suffixes", () => {
    expect(formatCurrency(1_280_000_000_000)).toBe("$1.28T");
    expect(formatCurrency(217_000_000)).toBe("$217.00M");
    expect(formatCurrency(1_500)).toBe("$1500.00");
  });
});
