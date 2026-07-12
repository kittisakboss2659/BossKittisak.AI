import "server-only";

export type NewsArticle = {
  title: string;
  source: string;
  url: string;
  publishedAt: string;
};

/** Contract for a licensed news backend (Sprint 8). */
export interface NewsProvider {
  readonly id: string;
  isConfigured(): boolean;
  fetchArticles(symbol: string): Promise<NewsArticle[]>;
}

/** Active provider while NEWS_API_KEY is unset. Returns an empty article list
 * rather than fabricated headlines — callers must render an explicit
 * "news unavailable" empty state, never placeholder stories. */
class UnavailableNewsProvider implements NewsProvider {
  readonly id = "unavailable";

  isConfigured(): boolean {
    return false;
  }

  async fetchArticles(): Promise<NewsArticle[]> {
    return [];
  }
}

export function isNewsConfigured(): boolean {
  return Boolean(process.env.NEWS_API_KEY);
}

export function getNewsProvider(): NewsProvider {
  return new UnavailableNewsProvider();
}
