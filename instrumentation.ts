// Next.js runs this file's `register()` once when the server process starts
// (both `next dev` and `next start`), before it serves any request. This is
// the standard place to fail fast on bad configuration and to wire up an APM
// / error-monitoring SDK (Sentry, Datadog, etc.) for a real deployment.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { validateProductionEnv } = await import("@/lib/env-validation");
    validateProductionEnv();

    // Monitoring hook: no APM/error-tracking provider is configured in this
    // environment (no credentials — see docs/INTEGRATIONS.md pattern). This
    // is the single place to initialize one, e.g.:
    //
    //   if (process.env.SENTRY_DSN) {
    //     const Sentry = await import("@sentry/nextjs");
    //     Sentry.init({ dsn: process.env.SENTRY_DSN, tracesSampleRate: 0.1 });
    //   }
    //
    console.log(`[boot] Boss AI starting — NODE_ENV=${process.env.NODE_ENV}`);
  }
}
