import "server-only";
import { isAIConfigured } from "@/lib/integrations/ai-provider";
import { isNewsConfigured } from "@/lib/integrations/news-provider";
import { isEmailConfigured } from "@/lib/integrations/email-provider";
import { isBillingConfigured } from "@/lib/integrations/billing-provider";

export type IntegrationStatus = {
  id: string;
  name: string;
  configured: boolean;
  requiredEnvVars: string[];
  description: string;
  roadmapSprint: string;
};

/** Single source of truth for "what external services does this deployment
 * have configured." Surfaced in /admin/integrations (super_admin only). Add a
 * new entry here whenever a new external-credential-gated feature is planned. */
export function getIntegrationStatuses(): IntegrationStatus[] {
  return [
    {
      id: "gemini",
      name: "AI Analysis (Google Gemini 2.5 Flash)",
      configured: isAIConfigured(),
      requiredEnvVars: ["GEMINI_API_KEY"],
      description: "Generative Asset Summary/Bull-Bear/Risk narratives, Boss AI Chat, and Portfolio AI Advisor narratives. Falls back to the deterministic Boss Score engine when unavailable.",
      roadmapSprint: "AI Integration",
    },
    {
      id: "news",
      name: "News Intelligence",
      configured: isNewsConfigured(),
      requiredEnvVars: ["NEWS_API_KEY"],
      description: "Licensed news ingestion, deduplication, and news-grounded analysis.",
      roadmapSprint: "Sprint 8",
    },
    {
      id: "email",
      name: "Email Delivery (Alerts)",
      configured: isEmailConfigured(),
      requiredEnvVars: ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASSWORD"],
      description: "Custom transactional email for price/risk/portfolio alerts. Supabase Auth's own confirmation and password-reset emails are separate and already functional.",
      roadmapSprint: "Sprint 9",
    },
    {
      id: "billing",
      name: "Billing & Subscriptions",
      configured: isBillingConfigured(),
      requiredEnvVars: ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"],
      description: "Premium membership checkout, subscription management, and entitlement enforcement.",
      roadmapSprint: "Sprint 10",
    },
  ];
}
