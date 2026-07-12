# External Integrations

This project follows one pattern for every credential-gated external service:
an **interface**, an **"unavailable" implementation** that's active by default
and never fabricates data, and a **single factory function** that's the only
place a real implementation gets wired in. The rest of the app depends only on
the interface, so activating a real provider never requires touching call
sites.

Live status for every integration in a running deployment is visible at
`/admin/integrations` (super_admin only), backed by `lib/integrations/registry.ts`.

## AI Analysis, Chat & Portfolio Advisor — `lib/integrations/ai-provider.ts`

- **Unlocks:** Generative Asset Summary/Bull-Bear/Risk/Catalyst narratives on
  every asset page, Boss AI Chat (`/ai-chat`), and the Portfolio AI Advisor
  narrative layer on `/portfolio`.
- **Env var:** `GEMINI_API_KEY` (Google Gemini, has a free tier; model defaults to `gemini-3.5-flash`, overridable via `GEMINI_MODEL` — see `docs/AI_INTEGRATION.md`)
- **Current behavior without it:** `getAIProvider()` returns a provider whose
  every method falls back to a **deterministic** result built entirely from
  real, already-computed numbers (Boss Score, confidence, risk, allocation,
  concentration) — never a fabricated narrative. Boss AI Chat returns an
  explicit "requires GEMINI_API_KEY" message instead of an answer.
- **Architecture:** see [`AI_INTEGRATION.md`](AI_INTEGRATION.md) for the full
  provider/prompt-builder/context-builder/cache/rate-limit design.
- **To activate:** set `GEMINI_API_KEY`. No code changes needed — the real
  `GeminiProvider` implementation is already wired into the single factory
  call site (`getAIProvider()`).

## News Intelligence — `lib/integrations/news-provider.ts`

- **Unlocks:** Real news headlines on Asset Analysis pages, plus (once both
  this and `GEMINI_API_KEY` are set) Gemini-generated summarization and
  sentiment classification of those real headlines
  (`lib/ai/news-intelligence.ts`).
- **Env var:** `NEWS_API_KEY`
- **Current behavior without it:** `fetchArticles()` returns an empty array
  and the Asset Analysis page shows an explicit "News is unavailable"
  message — no placeholder or template headlines are ever shown.
- **To activate:** implement `NewsProvider` against a licensed news API and
  swap `getNewsProvider()`. The summarization/sentiment path in
  `lib/ai/news-intelligence.ts` activates automatically once both this and
  Gemini are configured — no further wiring needed.

## Email Delivery (Alerts) — `lib/integrations/email-provider.ts`

- **Unlocks:** Sprint 9 — delivering price/Boss-Score/risk/portfolio alerts
  that users define at `/settings`.
- **Env vars:** `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`
- **Not affected either way:** Supabase Auth's own confirmation and
  password-reset emails, which use Supabase's built-in mailer and are
  configured separately in the Supabase Dashboard (see `PROJECT_CONTEXT.md`
  for that blocker, which is unrelated to this provider).
- **Current behavior without it:** `send()` returns `{ ok: false, error: ... }`.
  Alert rules can already be created at `/settings` (`alert_rules` table,
  `/api/alerts`) but nothing evaluates or delivers them yet — there is no
  background evaluator built. That's the remaining Sprint 9 work once SMTP is
  configured: a scheduled job that reads `alert_rules`, evaluates each
  condition against live market/Boss Score data, and writes to
  `alert_deliveries` via this provider.
- **To activate:** implement `EmailProvider` (e.g. via nodemailer/SMTP) and
  swap `getEmailProvider()`; then build the evaluation job described above.

## Billing & Subscriptions — `lib/integrations/billing-provider.ts`

- **Unlocks:** Sprint 10 — premium membership checkout and entitlement
  enforcement. The RBAC system already has a `premium` role
  (see `lib/auth/rbac.ts`) ready to receive it.
- **Env vars:** `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- **Current behavior without it:** `createCheckoutSession()` returns `null`.
- **Schema ready:** `subscription_plans` and `user_subscriptions`
  (migration `202607160001_billing_alerts_schema.sql`) exist with RLS, but
  are intentionally empty — no plan names or prices are seeded, since
  inventing pricing without your input would be fabricated business data.
- **To activate:** implement `BillingProvider` against Stripe (or another
  processor), add real rows to `subscription_plans` via the Supabase SQL
  Editor or a future admin UI, build the checkout + webhook route handlers,
  and swap `getBillingProvider()`.

## Migrations

All migrations in `supabase/migrations/` are confirmed applied to the live
database as of this document (verified via live PostgREST probes — see
`FINAL_RELEASE_REPORT.md`). Apply any future migration via the Supabase SQL
Editor or `supabase db push`; every migration in this repo is written to be
idempotent and safe to re-run.
