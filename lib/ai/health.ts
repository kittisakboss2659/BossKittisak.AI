import "server-only";

/** Process-wide, in-memory telemetry for the active AI provider. Reset on
 * every deploy/restart — this is a lightweight operational signal for the
 * admin AI Settings page, not a durable audit log. Real request/error
 * counters only; nothing here is fabricated or estimated. */
class AIHealthTracker {
  private lastSuccessAt: string | null = null;
  private lastErrorAt: string | null = null;
  private lastError: string | null = null;
  private requestCount = 0;
  private errorCount = 0;
  private totalTokens = 0;
  private recentLogs: Array<{ at: string; level: "info" | "error"; message: string }> = [];

  private pushLog(level: "info" | "error", message: string) {
    this.recentLogs.unshift({ at: new Date().toISOString(), level, message });
    if (this.recentLogs.length > 20) this.recentLogs.length = 20;
  }

  recordSuccess(message: string, tokensUsed?: number) {
    this.requestCount += 1;
    this.lastSuccessAt = new Date().toISOString();
    if (typeof tokensUsed === "number") this.totalTokens += tokensUsed;
    this.pushLog("info", message);
  }

  recordError(message: string) {
    this.requestCount += 1;
    this.errorCount += 1;
    this.lastErrorAt = new Date().toISOString();
    this.lastError = message;
    this.pushLog("error", message);
  }

  snapshot() {
    return {
      lastSuccessAt: this.lastSuccessAt,
      lastErrorAt: this.lastErrorAt,
      lastError: this.lastError,
      requestCount: this.requestCount,
      errorCount: this.errorCount,
      totalTokens: this.totalTokens,
      recentLogs: [...this.recentLogs],
    };
  }
}

export const aiHealthTracker = new AIHealthTracker();
