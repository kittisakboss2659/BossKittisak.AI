import "server-only";

const REQUIRED_ENV_VARS = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"] as const;

/** Fails fast at startup if required configuration is missing, instead of
 * letting the app boot and fail confusingly on the first request. Optional
 * integration credentials (OPENAI_API_KEY, SMTP_*, STRIPE_*, etc.) are
 * intentionally not checked here — those degrade gracefully per
 * lib/integrations/*, they don't block startup. */
export function validateProductionEnv(): void {
  const missing = REQUIRED_ENV_VARS.filter((name) => !process.env[name]);

  if (missing.length > 0) {
    const message = `Missing required environment variables: ${missing.join(", ")}. See .env.example.`;
    if (process.env.NODE_ENV === "production") {
      throw new Error(message);
    }
    console.warn(`[env-validation] ${message}`);
  }

  if (process.env.NEXT_PUBLIC_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error(
      "A Supabase service-role key is set under a NEXT_PUBLIC_ prefix, which exposes it to the browser. Remove the NEXT_PUBLIC_ prefix immediately.",
    );
  }
}
