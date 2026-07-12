import "server-only";
import { getLivePrice } from "@/lib/asset-analysis";

export type ConversionResult = {
  amountUsd: number;
  rate: number;
  source: string;
  asOf: string;
};

/** Converts an amount in `currency` to USD using a live rate. Only USD, EUR,
 * and THB are supported today (the only forex pairs this app already fetches
 * live from Yahoo Finance) — any other currency returns null rather than a
 * fabricated conversion rate. */
export async function convertToUsd(amount: number, currency: string): Promise<ConversionResult | null> {
  const normalized = currency.toUpperCase();
  if (normalized === "USD") {
    return { amountUsd: amount, rate: 1, source: "identity", asOf: new Date().toISOString() };
  }

  if (normalized === "EUR") {
    const quote = await getLivePrice("EURUSD=X");
    if (!quote) return null;
    return { amountUsd: amount * quote.price, rate: quote.price, source: "Yahoo Finance EURUSD=X", asOf: new Date().toISOString() };
  }

  if (normalized === "THB") {
    const quote = await getLivePrice("USDTHB=X");
    if (!quote || quote.price <= 0) return null;
    const rate = 1 / quote.price;
    return { amountUsd: amount * rate, rate, source: "Yahoo Finance USDTHB=X", asOf: new Date().toISOString() };
  }

  return null;
}
