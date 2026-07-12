# Boss AI — Project Context

> Source of truth for product, architecture, design, and delivery decisions.  
> Last updated: 2026-07-12  
> Current status: Sprint 3 implementation complete; RBAC/admin authorization upgrade complete; live positive-user email flow pending

## Project Vision

**Boss AI — AI Investment Intelligence** is a production SaaS for investment research across crypto, meme coins, US stocks, Thai stocks, Korean stocks, ETFs, gold, and forex.

The product will provide Boss Score™, AI Confidence, AI Summary, Technical Analysis, Fundamental Analysis, News Analysis, Risk Analysis, AI Picks, and Portfolio Advisor capabilities. It is an investment-intelligence product, not a broker, and must not represent analysis as guaranteed financial advice.

Each AI Picks category must return exactly three eligible assets: Crypto, Meme Coins, Growth Stocks, Dividend Stocks, and Momentum Stocks. Insufficient data must be disclosed rather than replaced with fabricated recommendations.

## Approved Decisions

- Continue from the existing repository; never recreate it.
- Preserve completed pages and the established UI/design language.
- Supabase replaces Prisma, SQLite, and NextAuth.
- Supabase Auth uses SSR-compatible cookie sessions.
- The installed Next.js 16.2.10 runtime is the implementation baseline for Sprint 2. Its request-boundary convention is `proxy.ts`, not the former `middleware.ts` filename.
- Proxy performs session refresh and early redirects; server/data-layer verification remains the authorization boundary.
- Dashboard and Portfolio are authenticated routes. Public market research pages remain accessible without authentication for now.
- Email confirmation is expected in production.
- Social login is excluded until explicitly approved and configured.
- Custom SMTP is required before production authentication launch.
- Supabase default email delivery is permitted only during development; production SMTP was explicitly deferred on 2026-07-12.
- English and Thai are required throughout the product.
- Work proceeds sprint by sprint. Every sprint requires approval, a passing production build, updated project documents, and a completed-work report.
- Do not begin the next sprint without explicit approval.

## Current Architecture

- Next.js 16.2.10 App Router
- React 19.2
- TypeScript 5 with strict checking
- Tailwind CSS 4
- Server and Client Components
- Next.js Route Handlers
- Next.js `proxy.ts` request boundary
- Supabase JavaScript and SSR clients
- Supabase Auth with PKCE/cookie sessions
- Supabase PostgreSQL migration foundation with Row Level Security
- Vercel deployment target
- Feature-oriented component folders
- Client-side English/Thai translation provider

Prisma, SQLite, NextAuth, and application-managed bcrypt password flows were removed from the active runtime in Sprint 2.

## Tech Stack

### Application

- Next.js
- React
- TypeScript
- Tailwind CSS
- Zod
- Lucide React

### Platform

- Supabase PostgreSQL
- Supabase Auth
- Supabase Row Level Security
- Vercel

### Data and AI Targets

- TradingView
- CoinGecko API
- Yahoo Finance (unofficial) for equities/forex/commodities
- Google Gemini (implemented — default model `gemini-3.5-flash`, overridable via `GEMINI_MODEL`; see `docs/AI_INTEGRATION.md`)
- Licensed news provider (not yet integrated — schema/UI ready, dormant until `NEWS_API_KEY` is set)

## Completed Features

### Product baseline

- Homepage
- Dashboard interface
- Markets interface
- Asset Detail
- AI Picks interface
- AI Analysis interface
- Opportunity Scanner
- Portfolio interface
- Boss AI branding
- Responsive dark blue/pink neon design foundation
- Language switcher
- Partial live market integration
- TradingView charts

### Sprint 2 — Supabase Authentication

- Supabase browser and server clients
- Validated Supabase configuration boundary
- Email/password registration
- Email confirmation callback
- Login
- Logout
- Forgot Password
- Password recovery callback
- Password update
- Cookie-backed session refresh
- Authenticated header state
- Protected Dashboard and Portfolio routes
- Server-side protected layouts
- Safe local return-path validation
- Profile migration with owner-only Row Level Security
- English and Thai authentication copy
- Supabase deployment/setup documentation
- Removal of Prisma, SQLite, NextAuth, and bcrypt auth runtime

Anonymous connection and protection tests pass. Positive registration, confirmation, recovery, session, and authenticated CRUD still require a development email test; production activation additionally requires the final production URL and custom SMTP.

### RBAC / Admin Authorization Upgrade

- Four-role model on `profiles.role`: `user`, `premium`, `admin`, `super_admin` (was `user`/`admin` only).
- `is_admin()` now returns true for both `admin` and `super_admin`; new `is_super_admin()` gates the highest privilege tier.
- Database-level protection (not just app-level): a `BEFORE UPDATE` trigger blocks any authenticated, non-super-admin request from changing a `role` column, and blocks demoting the last remaining `super_admin`; a `BEFORE DELETE` trigger blocks deleting the last remaining `super_admin`. Direct SQL Editor / service-role operations remain exempt (trusted operator context), so bootstrapping the first `super_admin` is still possible.
- New RLS policies: admins may update ordinary `user`/`premium` profiles but cannot touch `admin`/`super_admin` rows; only `super_admin` can update or delete any profile (including promoting/demoting other admins).
- New server-side guards in `lib/auth/rbac.ts`: `requireAdmin()` / `requireSuperAdmin()` for Server Components and layouts (redirect-based, matching the existing `requireUser()` pattern), and `requireAdminApi()` / `requireSuperAdminApi()` for Route Handlers (JSON error responses).
- `/admin` layout and `/api/admin/stats` now use these shared guards instead of an inline role check.
- Capabilities reserved for `super_admin` by policy — promoting/demoting admins, managing roles, deleting admins, system settings, API keys, AI configuration, deployment settings — are enforced at the database/helper layer now; no dedicated management UI exists yet for the settings/API-key/AI-config/deployment items since those subsystems haven't been built.

### Sprint 3 — User Data and Investment Workspace

- Connected Supabase project and verified email confirmation settings
- Applied profile, portfolio, position, watchlist, and watchlist-item migrations
- Verified PostgREST schema availability and anonymous RLS isolation
- Persistent user profile and Settings page
- Persistent default portfolio and manually recorded positions
- Persistent default watchlist and asset saving from Asset Detail
- Supabase-backed Dashboard user summary
- Authenticated CRUD APIs for profile, portfolio, and watchlist data
- Protected Dashboard, Portfolio, Settings, and user-data APIs
- English and Thai copy for new interfaces
- Passing lint, strict type checking, and production build

### AI Integration Sprint

- Gemini provider (`lib/integrations/ai-provider.ts`) behind the same interface/factory pattern as every other integration — retry, timeout, rate-limit backoff, structured JSON output (`lib/ai/gemini-client.ts`), prompt/context builders, in-memory response cache, model configurable via `GEMINI_MODEL`
- Deterministic-fallback narratives for every AI capability — never a fabricated response when Gemini is unconfigured or fails
- Fixed a real pre-existing bug: Asset Analysis's "Latest News" and "Related Assets" sections were rendering hardcoded fabricated headlines and static fake prices; now wired to the real `NewsProvider` abstraction (empty/honest state until `NEWS_API_KEY` is set) and live-fetched prices
- Asset Analysis pages now show a Gemini-generated Summary/Bull Case/Bear Case/Risks/Catalysts/Recommendation narrative, with a deterministic Boss-Score-derived fallback
- Boss AI Chat (`/ai-chat`, `/api/ai-chat`) — grounded only in real live quotes, Fear & Greed data, and the caller's real portfolio; rate-limited per caller (10 req/60s)
- Portfolio AI Advisor narrative layer, additive on top of the existing deterministic advisor statements
- News summarization/sentiment path (`lib/ai/news-intelligence.ts`) — dormant until both `NEWS_API_KEY` and `GEMINI_API_KEY` are set
- `/admin/ai-settings` (super_admin only) — real request/error/token counters, cache stats, recent activity log

## Pending Features

- Positive-user registration, email confirmation, recovery, session, and authenticated CRUD verification
- Production Site URL and callback configuration
- Production SMTP and sender-domain authentication
- Production market-data normalization and provider licensing
- Licensed news ingestion (schema/UI/summarization path ready, no provider integrated)
- Alerts evaluation/delivery (schema and CRUD exist; no background evaluator job built yet — needs SMTP)
- Premium membership and billing (schema ready, no payment processor integrated)
- Admin management UI (role changes, admin deletion) built on top of the RBAC foundation
- System settings and deployment settings screens (super_admin-only, not yet built — AI configuration status now covered by `/admin/ai-settings`)
- Observability/APM integration (wiring point exists in `instrumentation.ts`, no provider configured)
- Persistent Boss AI Chat history (currently client-side only for this session — see `docs/AI_INTEGRATION.md`)
- App-level rate limiting beyond `/api/ai-chat` (auth endpoints have no dedicated rate limit yet)
- Production security, accessibility, performance, legal, backup, and launch certification

## UI/UX Rules

- Premium, modern, minimal dark theme
- Blue and pink neon accents
- Preserve the current design language
- Do not redesign without explicit approval
- Reuse existing components; do not create near-duplicates
- Support desktop, tablet, and mobile
- Provide accessible labels, focus states, keyboard behavior, contrast, and semantic feedback
- Provide loading, empty, stale, success, and failure states
- Never label simulated or stale information as live
- Distinguish deterministic metrics, source data, and generative AI text
- Every user-facing feature must support English and Thai

## Coding Standards

- Inspect before editing and explain the implementation plan.
- Follow documentation bundled with the installed Next.js version for framework-sensitive work.
- Prefer Server Components and keep client boundaries small.
- Validate untrusted data with shared schemas.
- Avoid `any` and keep strict type safety.
- Keep secrets server-only; never expose a Supabase service-role key to clients.
- Apply deny-by-default RLS to user-owned data.
- Authorize close to the data or mutation, not only in Proxy or UI.
- Add intentional cache, timeout, retry, rate-limit, and stale-data policies.
- Never silently fall back to fabricated financial data.
- Preserve unrelated work and keep changes within the approved sprint.
- Run lint, type checking, tests, and a production build before sprint completion.
- Explain unresolved warnings and do not leave build errors.

## Folder Structure

```text
app/
├── api/
│   └── auth/          Supabase auth Route Handlers
├── auth/callback/     PKCE confirmation and recovery callback
├── dashboard/         Protected by route layout and Proxy
├── portfolio/         Protected by route layout and Proxy
└── ...                Existing product routes

components/
├── auth/
├── global/
├── i18n/
└── ...                Existing feature components

lib/
├── auth/              Validation and auth-domain helpers
├── supabase/          Browser, server, configuration, and Proxy clients
└── ...                Existing market and translation modules

supabase/
└── migrations/        Version-controlled PostgreSQL/RLS migrations

proxy.ts               Next.js 16 session refresh and optimistic route guard
```

## API Integrations

- **Supabase:** Authentication, sessions, profiles, PostgreSQL, and RLS. Active foundation; external environment setup pending.
- **CoinGecko:** Some crypto market data. Needs production key, validation, caching, quotas, and commercial-plan review.
- **Yahoo Finance:** Current prototype stock/ETF/gold/forex chart data. Unofficial endpoint; commercial suitability must be resolved.
- **TradingView:** Embedded charts. Symbol mappings, CSP, responsiveness, and commercial terms require launch review.
- **Google Gemini:** Implemented (default model `gemini-3.5-flash`, overridable via `GEMINI_MODEL`). Server-only, grounded (real data only, schema-validated structured JSON output), deterministic fallback on failure, rate-limited, cached. See `docs/AI_INTEGRATION.md`.
- **Vercel:** Deployment target. Production variables, previews, monitoring, and operational procedures remain pending.

## Sprint Roadmap

1. Existing product foundation — completed before production roadmap
2. Supabase foundation and authentication — implementation complete; live staging verification pending
3. User data and investment workspace — implementation complete; positive-user email test pending
4. Market data platform
5. Deterministic intelligence and Boss Score™
6. Gemini analysis, Boss AI Chat, and AI Picks — implemented
7. Advanced portfolio intelligence
8. News intelligence
9. Alerts and notifications
10. Premium membership and billing

The detailed acceptance criteria and verification gates are maintained in `PROJECT_ROADMAP.md`.

## Current Blockers and Required External Setup

Before production authentication launch:

- Configure a stable production Site URL and callback.
- Configure custom SMTP with a verified sender domain.
- Configure SPF, DKIM, and DMARC and disable email-link tracking.
- Test confirmation, session refresh, logout, recovery, and RLS with at least two users.
- Review CAPTCHA, auth rate limits, and Security Advisor findings.
- Apply `supabase/migrations/202607130001_rbac_roles.sql` to the live project (requires SQL Editor or `supabase db push`; no service-role key is available in this environment).
- Promote the initial `super_admin` account via SQL Editor: `update public.profiles set role = 'super_admin' where id = (select id from auth.users where email = 'kittisakboss.2659@gmail.com');` — must be run after the migration above and after that account has completed email confirmation.

## Next Action

Complete the positive-user development email test, then await project-owner review. Do not begin Sprint 4 without explicit approval.
