import "server-only";

type Entry<T> = { value: T; expiresAt: number };

/** Simple in-memory TTL cache for AI responses, keyed by a caller-supplied
 * string (typically a hash of the prompt + inputs). Deliberately not backed
 * by Redis or any external store — this is a single-instance, best-effort
 * cache to cut duplicate Gemini calls for identical requests within a short
 * window (e.g. two users viewing the same asset within a minute). It does
 * NOT survive a process restart and is NOT shared across instances in a
 * multi-instance deployment; see docs/AI_INTEGRATION.md. */
class TtlCache<T> {
  private store = new Map<string, Entry<T>>();
  private hits = 0;
  private misses = 0;

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) {
      this.misses += 1;
      return undefined;
    }
    if (entry.expiresAt < Date.now()) {
      this.store.delete(key);
      this.misses += 1;
      return undefined;
    }
    this.hits += 1;
    return entry.value;
  }

  set(key: string, value: T, ttlMs: number): void {
    this.store.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  get size(): number {
    return this.store.size;
  }

  get stats(): { hits: number; misses: number } {
    return { hits: this.hits, misses: this.misses };
  }

  clear(): void {
    this.store.clear();
    this.hits = 0;
    this.misses = 0;
  }
}

/** One process-wide cache instance for all Gemini-backed responses (asset
 * narratives, chat replies, portfolio narratives share the same store, keyed
 * distinctly by their own prompt hash). */
export const aiResponseCache = new TtlCache<unknown>();

export function hashKey(parts: unknown): string {
  const json = JSON.stringify(parts);
  let hash = 0;
  for (let i = 0; i < json.length; i++) {
    hash = (hash * 31 + json.charCodeAt(i)) | 0;
  }
  return hash.toString(36);
}
