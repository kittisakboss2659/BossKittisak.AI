# Boss AI — Project Roadmap

> Product: Boss AI — AI Investment Intelligence  
> Roadmap version: 1.0  
> Created: 2026-07-11  
> Status: Sprint 3 implementation complete; live positive-user email flow pending development email test

## Roadmap Principles

- Build a production SaaS, not a demo.
- Continue from the existing codebase and preserve the established UI direction.
- Do not redesign existing work unless explicitly requested.
- Each sprint must deliver a bounded, independently testable product increment.
- A sprint is complete only when its acceptance criteria and verification gate pass.
- Do not begin the next sprint without explicit approval.
- Never present simulated, stale, or fallback information as live investment data.
- Security, accessibility, localization, observability, and commercial data rights are product requirements, not final-stage additions.
- `PROJECT_CONTEXT.md`, once approved and created, is the project source of truth. If this roadmap conflicts with it, `PROJECT_CONTEXT.md` takes precedence.

## Current Baseline

The current repository includes initial versions of the Homepage, Dashboard, Markets, Asset Detail, AI Picks, AI Analysis, Scanner, Portfolio, authentication screens, branding, language switching, CoinGecko/Yahoo Finance requests, and TradingView charts.

The current implementation also contains transitional or prototype elements:

- NextAuth, Prisma, and SQLite instead of the approved Supabase direction
- Browser-local portfolio storage
- Simulated values in Markets, Scanner, and AI Picks
- Formula-based or placeholder AI analysis and news
- Partial English/Thai localization
- No production membership, billing, admin, alert, or observability foundation

The repository installs Next.js 16.2.10 although the original product specification named Next.js 15. Sprint 2 confirmed Next.js 16.2.10 as the active implementation baseline.

---

## Sprint 1 — Existing Product Foundation

### Status

Completed before the production roadmap was adopted.

### Delivered Baseline

- Homepage, Dashboard, Markets, Asset Detail, AI Picks, AI Analysis, Scanner, and Portfolio interfaces
- Boss AI branding and established dark blue/pink neon design language
- Responsive component foundation
- English/Thai language switcher and partial translation dictionary
- Initial CoinGecko, Yahoo Finance, and TradingView integrations

### Verification Note

Sprint 1 established the product interface baseline. Prototype data and transitional authentication discovered during the production audit are replaced in later sprints rather than treated as production-ready behavior.

---

## Sprint 2 — Supabase Foundation and Authentication

### Status

Implementation completed on 2026-07-11. Production build, lint, and type checking pass. Live email, callback, and RLS verification remain dependent on applying the included migration and providing a configured Supabase project and SMTP service.

### Outcome

Boss AI has a secure Supabase identity and session foundation without relying on Prisma, SQLite, NextAuth, or application-managed passwords.

### Scope

- Confirm and document the supported Next.js version.
- Add validated Supabase environment configuration.
- Add server and browser Supabase clients with secure cookie-based sessions.
- Implement email registration, email verification, login, logout, forgot password, and password reset.
- Add profiles through a version-controlled migration.
- Enable owner-only Row Level Security for profiles.
- Add server-side verification for protected routes.
- Update the header for authenticated and anonymous states.
- Complete English and Thai authentication copy.
- Remove transitional Prisma, SQLite, NextAuth, and bcrypt runtime usage only after the replacement passes verification.
- Document local Supabase setup and Vercel environment requirements.

### Explicitly Out of Scope

- Billing
- Admin UI
- Real AI scoring
- Portfolio transactions and performance accounting
- Persistent watchlists, roles, memberships, and premium entitlements
- Production market-provider replacement

### Acceptance Criteria

- A user can complete every supported authentication flow.
- Sessions persist securely across refreshes.
- Anonymous users cannot access protected user pages or data.
- Two test users cannot read or change each other's records.
- Existing public product pages continue to render.
- Authentication flows work in English and Thai.
- Prisma, SQLite, and NextAuth are absent from the active runtime.

### Independent Verification Gate

- Lint, type check, and production build pass.
- Authentication integration tests pass after the Supabase environment is connected.
- Profile RLS isolation tests pass with at least two users and an anonymous client after the migration is applied.
- Password-reset and email-verification flows pass after SMTP and redirect URLs are configured.
- Mobile, tablet, and desktop authentication smoke tests pass.
- No privileged Supabase secret appears in a client bundle.

---

## Sprint 3 — User Data and Investment Workspace

### Status

Implemented on 2026-07-12. Database migrations are applied, REST schema is available, RLS blocks anonymous reads, and lint, type checking, and production build pass. Positive registration/email confirmation remains to be tested with an authorized development email because production SMTP was explicitly deferred.

### Outcome

Authenticated users have a persistent profile, default portfolio, positions, and watchlist. Dashboard summaries reflect their Supabase data without changing the Boss AI design language.

### Scope Delivered

- Verified email/password registration settings and required email confirmation.
- Applied profile, portfolio, position, watchlist, and watchlist-item migrations.
- Added owner-only RLS policies and automatic default-record creation.
- Added profile read/update API and Settings interface.
- Added portfolio and watchlist CRUD APIs.
- Replaced browser-only saved assets with Supabase watchlist persistence.
- Added manually recorded portfolio positions and cost-basis summary.
- Connected Dashboard user summary to Supabase.
- Protected Dashboard, Portfolio, Settings, and all user-data APIs.
- Preserved the existing visual design and added English/Thai copy.

### Verification Gate

- Five database tables are reachable through PostgREST.
- Anonymous requests return zero database rows.
- Anonymous user-data API requests return `401`.
- Protected pages redirect to login with safe local return paths.
- Lint, strict type checking, and production build pass.
- Registration, confirmation, recovery, and authenticated CRUD require a positive-user test before production activation.

### Deferred Production Requirements

- Stable production Site URL and callback
- Custom SMTP, verified sender domain, SPF, DKIM, and DMARC
- CAPTCHA and production auth-rate-limit review

---

## Interim — RBAC and Admin Authorization Upgrade

### Status

Implementation complete on 2026-07-12. Applied as an additive migration on top of the Sprint 2 admin foundation; does not renumber or replace Sprint 4 below.

### Outcome

Boss AI supports a four-tier role model (`user`, `premium`, `admin`, `super_admin`) enforced at both the database (RLS policies, triggers) and application (shared server-side guards) layers, replacing the previous binary `user`/`admin` check.

### Scope Delivered

- Expanded the `profiles.role` check constraint to `user`, `premium`, `admin`, `super_admin`.
- `is_admin()` recognizes `admin` and `super_admin`; new `is_super_admin()` recognizes `super_admin` only.
- Database triggers block any non-super-admin authenticated request from changing a role, and block demoting or deleting the last remaining `super_admin`.
- RLS: admins can manage ordinary `user`/`premium` profiles only; only `super_admin` can modify or delete `admin`/`super_admin` profiles, satisfying "admin cannot modify or delete a super_admin."
- Shared authorization helpers (`lib/auth/rbac.ts`): `requireAdmin()` / `requireSuperAdmin()` for Server Components, `requireAdminApi()` / `requireSuperAdminApi()` for Route Handlers.
- `/admin` layout and `/api/admin/stats` migrated to the shared guards.

### Explicitly Out of Scope (this pass)

- Admin management UI (promote/demote/delete admins from a screen)
- System settings, API key management, AI configuration, and deployment settings features — reserved for `super_admin` by policy/helper design, but the underlying features don't exist yet

### Verification Gate

- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
- `is_admin()`/`is_super_admin()` confirmed present and permission-gated on the live database.
- Role-change and delete triggers verified against the migration SQL (last-super-admin protection, non-super-admin block).
- Full live promotion of the initial `super_admin` account requires manual SQL execution (no service-role key available in the development environment) — see Current Blockers.

---

## Sprint 4 — Market Data Platform

### Outcome

Boss AI serves normalized, validated, timestamped market data through a provider-independent layer, with no random values represented as live data.

### Scope

- Define canonical asset identities, asset classes, symbols, exchanges, currencies, and provider mappings.
- Add a server-only market-data access layer with provider adapters.
- Normalize crypto, meme coins, US stocks, Thai stocks, Korean stocks, ETFs, gold, and forex.
- Add runtime validation for third-party responses.
- Define freshness, caching, revalidation, timeout, retry, and stale-data rules by asset class.
- Add provider error handling and explicit unavailable/stale UI states.
- Add market-hours and exchange-timezone awareness where applicable.
- Replace random values in Markets and Scanner with real or explicitly unavailable data.
- Add API rate controls and provider usage monitoring.
- Review Yahoo Finance usage and document the commercially acceptable production provider decision.
- Preserve existing Markets and Dashboard visual design.

### Explicitly Out of Scope

- Generative AI analysis
- News ingestion
- User alerts
- Billing

### Acceptance Criteria

- Every supported asset class resolves through a canonical asset record.
- API responses identify source and observation time.
- Invalid provider payloads fail safely.
- Provider downtime produces a clear stale or unavailable state, never fabricated values.
- Markets filters and search return stable, repeatable results.
- Cache behavior matches the documented freshness policy.
- No production market endpoint uses `Math.random()`.

### Independent Verification Gate

- Unit tests pass for symbol normalization, formatting, validation, and provider mapping.
- Contract tests pass against recorded provider fixtures.
- Timeout, rate-limit, malformed-response, and provider-outage tests pass.
- Dashboard, Markets, Asset Detail, and Scanner smoke tests pass across all asset classes.
- Provider credentials and licensing decision are documented.

---

## Sprint 5 — Deterministic Intelligence and Boss Score™

### Outcome

Boss AI produces explainable, versioned quantitative signals from market data before generative AI is introduced.

### Scope

- Define the Boss Score™ methodology and versioning policy.
- Define AI Confidence as a calibrated data-confidence/signal-confidence measure, not a guarantee.
- Build deterministic technical indicators and market-regime inputs.
- Add asset-class-aware scoring weights.
- Add risk, liquidity, momentum, volatility, and data-quality components.
- Define fundamental inputs for supported securities where licensed data is available.
- Store score snapshots with source timestamps and methodology versions.
- Add support/resistance and risk calculations with documented formulas.
- Display score composition and data limitations without redesigning current pages.
- Add mandatory investment-risk disclosures.

### Explicitly Out of Scope

- OpenAI-generated narratives
- News sentiment
- Portfolio personalization
- Alerts

### Acceptance Criteria

- Identical inputs and methodology versions produce identical outputs.
- Every score can be traced to component values, source timestamps, and a methodology version.
- Missing or stale inputs reduce confidence or prevent scoring according to documented rules.
- Asset-class differences are handled explicitly.
- No score is labeled as a guaranteed prediction or financial advice.

### Independent Verification Gate

- Golden-fixture tests pass for each supported asset class.
- Boundary tests pass for missing, stale, extreme, and zero-volume data.
- Score ranges and component weights pass invariant tests.
- A documented sample calculation can be reproduced manually.
- Existing Asset Detail and Analysis interfaces pass regression tests.

---

## Sprint 6 — OpenAI Analysis and AI Picks

### Outcome

Boss AI provides grounded, structured, bilingual AI analysis and exactly three ranked recommendations in each required AI Picks category.

### Scope

- Add server-only OpenAI integration.
- Use structured outputs validated against versioned schemas.
- Ground prompts in current market data, deterministic scores, and data provenance.
- Generate AI Summary, Technical Analysis, Fundamental Analysis, and Risk Analysis.
- Implement the five AI Picks categories: Crypto, Meme Coins, Growth Stocks, Dividend Stocks, and Momentum Stocks.
- Return exactly three eligible assets per category when sufficient data exists.
- Define safe insufficient-data behavior instead of filling ranks with fabricated assets.
- Store prompt version, model version, input snapshot reference, latency, and usage metadata.
- Add response caching, budgets, timeouts, retries, and graceful degradation.
- Add English and Thai generation or controlled translation workflows.
- Clearly distinguish deterministic metrics from generative explanations.

### Explicitly Out of Scope

- News ingestion and news-grounded analysis
- Portfolio Advisor
- User alerts
- Premium billing

### Acceptance Criteria

- AI responses conform to the structured schema.
- Every analysis references a current input snapshot and methodology version.
- Every populated category contains exactly three unique eligible assets.
- Insufficient data is shown explicitly and never replaced by invented information.
- AI output does not claim certainty or guaranteed returns.
- English and Thai outputs preserve numeric facts and risk meaning.
- API costs and per-user usage are measurable and limited.

### Independent Verification Gate

- Schema, grounding, injection-resistance, timeout, and malformed-output tests pass.
- Fixed-fixture AI evaluations meet agreed factuality, relevance, and risk thresholds.
- Pick-count, uniqueness, ranking, and eligibility tests pass.
- Cost-budget and rate-limit tests pass.
- Human review passes for representative English and Thai analyses.

---

## Sprint 7 — Advanced Portfolio Intelligence

### Outcome

Authenticated users can maintain real investment portfolios, review performance and allocation, and receive grounded portfolio-level intelligence.

### Scope

- Keep watchlists and portfolios as separate concepts.
- Add portfolios, accounts, transactions, holdings, cash balances, and base-currency preferences.
- Support buy, sell, deposit, withdrawal, fee, dividend, and split-adjustment events as required.
- Calculate positions from an immutable transaction ledger.
- Add cost basis, realized/unrealized return, allocation, concentration, and currency conversion.
- Support multiple portfolios per user if approved during detailed planning.
- Add portfolio risk aggregation and diversification analysis.
- Add a grounded Portfolio Advisor using holdings, market data, and deterministic risk measures.
- Add CSV import with validation, preview, and duplicate protection.
- Preserve the established visual system.

### Explicitly Out of Scope

- Broker execution or brokerage account custody
- Automatic broker synchronization unless separately approved
- Billing
- Notification delivery

### Acceptance Criteria

- Transactions deterministically produce correct holdings and cash balances.
- Users can access only their own portfolios under RLS.
- Returns and allocations use documented formulas and observation timestamps.
- Currency conversion identifies its exchange-rate source and timestamp.
- Portfolio Advisor statements are grounded in portfolio facts and include risk disclosures.
- Import failures do not partially corrupt portfolio data.

### Independent Verification Gate

- Ledger tests pass for buys, partial sells, full exits, fees, dividends, and corrections.
- Cost-basis and return fixtures pass for agreed accounting methods.
- RLS tests pass for portfolios, transactions, and holdings.
- CSV validation, duplicate, rollback, and malformed-file tests pass.
- Portfolio UI passes responsive and accessibility checks.

---

## Sprint 8 — News Intelligence

### Outcome

Boss AI delivers licensed, deduplicated, asset-linked news with grounded summaries and sentiment analysis.

### Scope

- Integrate an approved commercial news provider.
- Ingest and normalize articles with source, author, publication time, URL, and asset associations.
- Add deduplication, topic classification, relevance scoring, and language detection.
- Add asset and market news feeds.
- Generate AI summaries and sentiment grounded only in licensed article content and metadata.
- Add citations linking users to source articles.
- Add freshness, correction, takedown, and provider-failure behavior.
- Add English and Thai interface coverage; translation of licensed content must follow provider rights.
- Add news signals as a versioned input to analysis without silently changing historical score methodology.

### Explicitly Out of Scope

- User notification delivery
- Social-media ingestion unless separately approved
- Billing

### Acceptance Criteria

- Every article shows its source and publication time.
- Duplicate stories are consolidated according to documented rules.
- AI summaries remain traceable to specific source articles.
- Sentiment records identify model, prompt, source set, and timestamp.
- Removed or corrected provider content is handled appropriately.
- Provider failure never produces invented headlines.

### Independent Verification Gate

- Ingestion contract and fixture tests pass.
- Deduplication and asset-linking precision meet agreed thresholds.
- Citation integrity tests pass.
- AI news evaluation passes factual consistency and source-grounding thresholds.
- News pages pass responsive, accessibility, empty-state, and outage tests.

---

## Sprint 9 — Alerts and Notification System

### Outcome

Users can create reliable alerts for prices, Boss Score™, risk, news, and portfolio conditions and receive controlled notifications.

### Scope

- Add alert definitions, conditions, schedules, states, delivery attempts, and audit history.
- Support price, percentage change, Boss Score™, confidence, risk, news, and portfolio alerts.
- Add background evaluation with idempotency and duplicate suppression.
- Add in-app notifications and email delivery first.
- Add user timezone, quiet hours, frequency caps, and channel preferences.
- Add unsubscribe and notification-consent controls.
- Add retry, dead-letter, and provider-outage handling.
- Add per-plan alert limits without enabling billing yet.
- Localize alert creation and notification templates in English and Thai.

### Explicitly Out of Scope

- Trading execution
- SMS or push notifications unless approved during sprint planning
- Paid subscription checkout

### Acceptance Criteria

- Users can create, pause, edit, and delete only their own alerts.
- Each qualifying event sends no more than the allowed notification count.
- Quiet hours and frequency caps are enforced.
- Notification failures are retried safely without duplicate delivery.
- Every delivery has an auditable status.
- Unsubscribe and preference changes take effect reliably.

### Independent Verification Gate

- Condition-evaluation tests pass with fixed market fixtures.
- Idempotency, duplicate suppression, retry, and dead-letter tests pass.
- RLS and authorization tests pass for alerts and notifications.
- English and Thai template snapshot tests pass.
- End-to-end staging delivery succeeds through each enabled channel.

---

## Sprint 10 — Premium Membership and Billing

### Outcome

Boss AI can sell and enforce premium plans securely with auditable subscriptions and feature entitlements.

### Scope

- Define Free and Premium plan entitlements and usage limits.
- Integrate the approved billing provider.
- Add checkout, customer portal, subscription status, cancellation, renewal, and failed-payment flows.
- Add verified, idempotent webhook processing.
- Store billing-customer references, subscription state, invoices metadata, and entitlement history safely.
- Enforce entitlements server-side for AI usage, alerts, portfolio capabilities, and premium content.
- Add localized pricing and account-management interfaces.
- Add trial and promotional rules only if explicitly approved.
- Add billing audit logs and operational recovery procedures.

### Explicitly Out of Scope

- Native mobile purchases
- Complex enterprise contracts
- Admin analytics beyond what is required to operate billing safely

### Acceptance Criteria

- Users can subscribe, manage, and cancel through supported billing flows.
- Signed webhook events update subscription state exactly once.
- Client-side changes cannot grant premium access.
- Entitlements remain consistent during renewals, cancellations, payment failures, and webhook retries.
- Billing pages clearly state price, renewal terms, and plan limitations.
- No raw payment-card data enters Boss AI systems.

### Independent Verification Gate

- Billing-provider sandbox tests pass for the complete subscription lifecycle.
- Webhook signature, replay, ordering, and idempotency tests pass.
- Entitlement authorization tests pass at UI, API, and database boundaries.
- Billing recovery runbook is tested with simulated failed and delayed events.
- English and Thai billing interfaces pass review.

---

## Operations Gate — Admin and Observability

### Outcome

Authorized operators can safely run Boss AI and diagnose product, provider, AI, billing, and notification issues without direct production database manipulation.

### Scope

- Add a role-protected Admin Dashboard.
- Add user, role, membership, and account-status operations with least privilege.
- Add provider health, freshness, quota, and error monitoring.
- Add OpenAI usage, cost, latency, cache, and evaluation monitoring.
- Add alert-delivery and billing-webhook operational views.
- Add immutable audit logs for sensitive administrative actions.
- Add structured application logging, error tracking, performance monitoring, and Core Web Vitals collection.
- Add feature flags and safe operational controls where justified.
- Add support-safe user lookup without exposing unnecessary private data.
- Add incident, rollback, and data-correction procedures.

### Explicitly Out of Scope

- Broad content-management functionality unrelated to operations
- Unrestricted impersonation
- Production launch certification

### Acceptance Criteria

- Non-admin users cannot access admin pages, APIs, or data.
- Sensitive administrative actions require explicit authorization and create audit records.
- Operators can identify stale providers, AI failures, billing failures, and notification backlogs.
- Personally identifiable information is minimized in logs and operational views.
- Alerts exist for agreed critical service failures and budget thresholds.

### Independent Verification Gate

- Admin role and privilege-escalation tests pass.
- Audit-log completeness tests pass for all sensitive actions.
- Synthetic provider, AI, billing, and notification failures trigger expected operational signals.
- Log redaction and secret-scanning checks pass.
- Incident-response tabletop test is completed and documented.

---

## Production Launch Gate — Hardening and Release Approval

### Outcome

Boss AI meets the agreed production launch bar for security, reliability, performance, accessibility, legal readiness, and operations.

### Scope

- Complete end-to-end regression testing across all approved features.
- Complete security threat modeling and remediation.
- Review authentication, authorization, RLS, rate limits, CSP, security headers, secrets, and dependency risks.
- Complete accessibility review against the agreed WCAG target.
- Optimize Core Web Vitals, server performance, caching, bundles, images, and third-party scripts.
- Add backup, restore, retention, and disaster-recovery procedures.
- Add production database migration and rollback procedures.
- Add Terms, Privacy, risk disclosures, subscription terms, and required consent flows with qualified legal review.
- Confirm commercial rights for market and news data providers.
- Define service-level objectives, incident ownership, on-call expectations, and launch monitoring.
- Execute staging soak tests, load tests, deployment rehearsal, rollback rehearsal, and production smoke tests.
- Prepare launch checklist and post-launch monitoring plan.

### Explicitly Out of Scope

- New product features not required for launch
- Unapproved redesign work
- Expansion into brokerage execution

### Acceptance Criteria

- All critical user journeys pass end to end in English and Thai.
- No unresolved critical or high-severity security findings remain.
- Accessibility, performance, reliability, and error-rate targets meet the approved launch thresholds.
- Backup restoration and deployment rollback are demonstrated successfully.
- Production secrets, domains, callback URLs, provider plans, and monitoring are configured.
- Legal and data-licensing reviews are complete.
- The launch checklist has named owners and no unresolved blocking items.

### Independent Verification Gate

- Full CI suite and production build pass from a clean environment.
- External or independent security review is completed for launch-critical surfaces.
- Load and soak tests pass approved capacity targets.
- Staging deployment, migration, rollback, restore, and incident drills pass.
- Product-owner launch approval is recorded before production release.

---

## Cross-Sprint Quality Gates

Every sprint must include, where relevant:

- Updated architecture and decision documentation
- Migration and rollback notes
- Linting and strict type checking
- Production build verification
- Unit and integration tests
- Authorization and RLS tests
- Responsive checks on mobile, tablet, and desktop
- English and Thai verification
- Accessibility review
- Loading, empty, stale, and failure-state verification
- Security review proportional to the change
- Observability for new production-critical behavior
- Regression checks for previously completed features

## Sprint Approval Protocol

Before each sprint begins:

1. Read the approved `PROJECT_CONTEXT.md` and this roadmap.
2. Inspect the current codebase and completed sprint state.
3. Present the detailed implementation plan, data model, security impact, risks, acceptance criteria, and test plan.
4. Resolve material decisions with the project owner.
5. Wait for explicit approval.

At the end of each sprint:

1. Run the sprint verification gate.
2. Report completed work, evidence, limitations, and operational requirements.
3. Update source-of-truth documentation with approved decisions.
4. Stop and wait for approval before starting the next sprint.

## Roadmap Change Control

- This roadmap is a strategic sequence, not automatic authorization to implement every sprint.
- Sprint scope may be refined before approval, but must remain independently testable.
- Material scope additions require updated acceptance criteria and risk review.
- Urgent security or reliability fixes may be prioritized, but must be documented.
- A sprint cannot be marked complete when required verification remains unfinished.
