import "server-only";

export type ConversationTurn = {
  role: "user" | "model";
  text: string;
};

export type AssetAnalysisContext = {
  symbol: string;
  name: string;
  category: string;
  currentPrice: string;
  changePct: number;
  bossScore: number;
  confidence: number;
  risk: number;
  riskLabel: string;
  indicators: Array<{ label: string; value: string }>;
  supports: { s1: string; s2: string };
  resistances: { r1: string; r2: string };
};

export type AssetNarrative = {
  summary: string;
  bullCase: string[];
  bearCase: string[];
  risks: string[];
  catalysts: string[];
  recommendation: string;
  confidence: number;
  reasoning: string;
};

export type ChatContext = {
  message: string;
  history: ConversationTurn[];
  /** Real, server-fetched grounding data serialized to text — market quotes,
   * portfolio holdings, Boss Score components, etc. Never invented. */
  groundingData: string;
};

export type ChatReply = {
  text: string;
  available: boolean;
  provider: string;
};

export type PortfolioAdvisorContext = {
  baseCurrency: string;
  holdings: Array<{
    symbol: string;
    assetType: string;
    quantity: number;
    marketValueUsd: number | null;
    unrealizedPnL: number | null;
  }>;
  allocation: Array<{ symbol: string; percent: number }>;
  concentration: { symbol: string; percent: number } | null;
  riskDistribution: { low: number; moderate: number; high: number };
};

export type PortfolioNarrative = {
  summary: string;
  diversification: string;
  concentrationWarning: string | null;
  rebalancingSuggestions: string[];
  reasoning: string;
};

/** Every AI capability this app uses, behind one contract. Implementing this
 * and wiring it into getAIProvider() (lib/integrations/ai-provider.ts) is the
 * entire integration surface — no caller needs to know which backend is
 * active or whether it's the unavailable fallback. */
export interface AIProvider {
  readonly id: string;
  isConfigured(): boolean;
  generateAssetNarrative(context: AssetAnalysisContext): Promise<{ narrative: AssetNarrative | null; available: boolean; provider: string; error?: string }>;
  chat(context: ChatContext): Promise<ChatReply>;
  generatePortfolioNarrative(context: PortfolioAdvisorContext): Promise<{ narrative: PortfolioNarrative | null; available: boolean; provider: string; error?: string }>;
}

export type AIHealthStatus = {
  configured: boolean;
  provider: string;
  lastSuccessAt: string | null;
  lastErrorAt: string | null;
  lastError: string | null;
  requestCount: number;
  errorCount: number;
  cacheSize: number;
  cacheHits: number;
  cacheMisses: number;
};
