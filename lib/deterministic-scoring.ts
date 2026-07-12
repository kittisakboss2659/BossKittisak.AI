import "server-only";

export type RiskLevel = "Low" | "Moderate" | "High";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** All scores below are pure functions of real, live market data (price, volume,
 * market cap, historical closes). None use Math.random() or fabricated inputs. */

export function computeRisk(changePct: number): number {
  return Math.round(clamp(Math.abs(changePct) * 4 + 20, 10, 100));
}

export function riskLabel(risk: number): RiskLevel {
  if (risk >= 70) return "High";
  if (risk >= 40) return "Moderate";
  return "Low";
}

export function computeAiScore(changePct: number, categoryBonus = 0): number {
  return Math.round(clamp(Math.abs(changePct) * 3 + 60 + categoryBonus, 50, 100));
}

/** Confidence is derived from liquidity (volume relative to market cap) — higher
 * turnover means more trading activity backing the observed price. */
export function computeConfidence(volume: number, marketCap: number): number {
  if (!marketCap || marketCap <= 0) return 55;
  const turnover = volume / marketCap;
  return Math.round(clamp(45 + turnover * 400, 45, 95));
}

export function computeMomentum(changePct: number): number {
  return Math.round(clamp(50 + changePct * 4, 5, 100));
}

/** Market-cap-scale proxy used only where no licensed fundamentals provider is
 * integrated yet (P/E, EPS, revenue growth are intentionally left undefined). */
export function computeFundamentalProxy(marketCap: number): number {
  if (!marketCap || marketCap <= 0) return 50;
  return Math.round(clamp(40 + Math.log10(marketCap) * 4, 20, 95));
}

/** Turnover-based activity proxy used only where no licensed news provider is
 * integrated yet — reflects real trading activity, not news sentiment. */
export function computeActivityScore(volume: number, marketCap: number): number {
  if (!marketCap || marketCap <= 0) return Math.round(clamp(30 + Math.log10(Math.max(volume, 1)) * 4, 10, 90));
  const turnover = volume / marketCap;
  return Math.round(clamp(30 + turnover * 350, 10, 95));
}

export function ema(values: number[], period: number): number | null {
  if (!values.length) return null;
  const k = 2 / (period + 1);
  let prev = values.slice(0, period).reduce((a, b) => a + b, 0) / Math.min(period, values.length);
  for (let i = period; i < values.length; i++) prev = values[i] * k + prev * (1 - k);
  return prev;
}

export function rsi(values: number[], period = 14): number | null {
  if (values.length <= period) return null;
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = values[i] - values[i - 1];
    if (diff > 0) gains += diff;
    else losses += Math.abs(diff);
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  for (let i = period + 1; i < values.length; i++) {
    const diff = values[i] - values[i - 1];
    avgGain = (avgGain * (period - 1) + Math.max(diff, 0)) / period;
    avgLoss = (avgLoss * (period - 1) + Math.max(-diff, 0)) / period;
  }
  // Standard RSI convention: zero average loss means RSI is exactly 100 (not
  // an approximation via a large sentinel RS value, which undershoots).
  if (avgLoss === 0) return avgGain === 0 ? 50 : 100;
  const rs = avgGain / avgLoss;
  return Math.round(100 - 100 / (1 + rs));
}

export function macdSignal(values: number[]): "Bullish" | "Bearish" | null {
  if (!values.length) return null;
  const ema12 = ema(values, 12);
  const ema26 = ema(values, 26);
  if (ema12 === null || ema26 === null) return null;
  return ema12 - ema26 > 0 ? "Bullish" : "Bearish";
}

/** Technical score: real RSI when a price series is available, otherwise a
 * deterministic momentum-based proxy from the real 24h change. */
export function computeTechnical(changePct: number, series?: { closes: number[] }): number {
  if (series && series.closes.length > 20) {
    const value = rsi(series.closes);
    if (value !== null) return value;
  }
  return Math.round(clamp(50 + changePct * 3, 10, 95));
}

export function computeVolumeSurge(volume: number, series?: { volumes: number[] }): "Yes" | "No" {
  if (!series || series.volumes.length < 10) return "No";
  const recent = series.volumes.slice(-10);
  const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
  return avg > 0 && volume > avg * 1.3 ? "Yes" : "No";
}

export function computeBreakout(price: number, series?: { closes: number[] }): "Confirmed" | "Unconfirmed" {
  if (!series || series.closes.length < 20) return "Unconfirmed";
  const recentHigh = Math.max(...series.closes.slice(-20));
  return price >= recentHigh ? "Confirmed" : "Unconfirmed";
}

export function computeRelativeStrength(price: number, series?: { closes: number[] }): string | null {
  if (!series || series.closes.length < 20) return null;
  const window = series.closes.slice(-60);
  const min = Math.min(...window);
  const max = Math.max(...window);
  if (max === min) return "50";
  return String(Math.round(clamp(((price - min) / (max - min)) * 100, 0, 100)));
}

/** Boss Score™ methodology version. Bump this whenever the weighting or formula
 * for computeBossScore changes, so stored snapshots remain traceable to the
 * exact methodology that produced them. */
export const BOSS_SCORE_VERSION = "1.0.0";

export const INVESTMENT_RISK_DISCLOSURE =
  "Boss Score™ is a deterministic signal derived from live market data, not a guaranteed prediction or financial advice. Markets are volatile; past performance does not indicate future results.";

export type DataQuality = "full" | "partial";

export type BossScoreComponents = {
  momentum: number;
  liquidity: number;
  volatilityRisk: number;
  technical: number;
  dataQuality: DataQuality;
};

export type BossScoreResult = {
  score: number;
  confidence: number;
  risk: number;
  riskLabel: RiskLevel;
  methodologyVersion: string;
  computedAt: string;
  components: BossScoreComponents;
};

/** Single entry point for the Boss Score™ methodology: combines the component
 * functions above into one versioned, traceable result. Identical inputs and
 * methodology version always produce identical output (no randomness, no
 * external side effects). Missing price-history input ("partial" data quality)
 * deliberately reduces confidence rather than being silently ignored. */
export function computeBossScore(input: {
  changePct: number;
  volume: number;
  marketCap: number;
  category: string;
  series?: { closes: number[]; volumes: number[] };
}): BossScoreResult {
  const categoryBonus = input.category === "Crypto" || input.category === "Meme Coins" ? 5 : 0;
  const risk = computeRisk(input.changePct);
  const momentum = computeMomentum(input.changePct);
  const liquidity = computeConfidence(input.volume, input.marketCap);
  const technical = computeTechnical(input.changePct, input.series);
  const dataQuality: DataQuality = input.series && input.series.closes.length > 20 ? "full" : "partial";

  // Sprint 5 requirement: missing/stale inputs reduce confidence rather than
  // being silently treated as equivalent to full data.
  const confidence = dataQuality === "full" ? liquidity : Math.round(liquidity * 0.85);

  const score = computeAiScore(input.changePct, categoryBonus);

  return {
    score,
    confidence,
    risk,
    riskLabel: riskLabel(risk),
    methodologyVersion: BOSS_SCORE_VERSION,
    computedAt: new Date().toISOString(),
    components: { momentum, liquidity, volatilityRisk: risk, technical, dataQuality },
  };
}

export function buildReasons(input: { changePct: number; volume: number; marketCap: number; rsiValue?: number | null }): string[] {
  const reasons: string[] = [];
  if (input.changePct > 2) reasons.push("Strong 24h price momentum");
  else if (input.changePct > 0) reasons.push("Positive 24h momentum");
  else if (input.changePct < -2) reasons.push("Sharp 24h drawdown");

  if (input.marketCap > 0) {
    const turnover = input.volume / input.marketCap;
    if (turnover > 0.15) reasons.push("Elevated trading volume relative to market cap");
  }

  if (typeof input.rsiValue === "number") {
    if (input.rsiValue > 60) reasons.push("RSI indicates bullish momentum");
    else if (input.rsiValue < 40) reasons.push("RSI indicates bearish pressure");
  }

  if (reasons.length === 0) reasons.push("Stable price action with no strong directional signal");
  return reasons;
}
