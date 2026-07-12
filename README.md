# Boss AI (BossKittisak.AI)

AI-assisted investment-intelligence platform: real-time crypto/stock/forex market data, a deterministic Boss Score™ scoring engine, portfolio tracking with an immutable transaction ledger, and Gemini-backed AI analysis, chat, and portfolio advisory — all with a strict no-fabrication policy (see [Principles](#principles) below).

## Stack

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript (strict) · Tailwind CSS 4 · Supabase (Auth, Postgres, RLS) · Google Gemini 2.5 Flash (optional, degrades gracefully) · Vitest + Playwright.

## Getting Started

```bash
npm install
cp .env.example .env.local   # fill in your Supabase project values
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

See [`.env.example`](.env.example) for the full list with comments. Required: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Everything else (Gemini AI, news, email, billing) is optional — each feature degrades to an explicit "unavailable" or deterministic-fallback state rather than faking data when its credential is unset. See [`docs/INTEGRATIONS.md`](docs/INTEGRATIONS.md) and [`docs/AI_INTEGRATION.md`](docs/AI_INTEGRATION.md) for what each one unlocks.

## Database

All schema lives in `supabase/migrations/*.sql`, applied in filename order via the Supabase SQL Editor (no CLI/service-role access is assumed). Every migration is idempotent (`create table if not exists`, `drop policy/trigger if exists` before creation) and safe to re-run.

## Testing

```bash
npm run test        # Vitest — unit tests (deterministic scoring, portfolio ledger, AI prompt builders/cache/rate-limit)
npm run test:watch  # Vitest, watch mode
npm run test:e2e    # Playwright — e2e (auth boundaries, public pages, login flow, AI chat)
```

## Quality Gates

```bash
npm run typecheck
npm run lint
npm run build
```

Run all four (`typecheck`, `lint`, `test`, `test:e2e`, `build`) before considering any change complete.

## Deployment

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for Docker and Vercel deployment steps, and [`FINAL_PRODUCTION_REPORT.md`](FINAL_PRODUCTION_REPORT.md) / [`FINAL_RELEASE_REPORT.md`](FINAL_RELEASE_REPORT.md) for the latest production-readiness verification.

## Principles

- **Never fabricate data.** No `Math.random()`, no seeded fake prices, no placeholder news, no canned AI narratives dressed up as real analysis. Every number on screen traces back to a live fetch or a deterministic computation.
- **Deterministic-first.** The Boss Score™ engine (`lib/deterministic-scoring.ts`) is versioned, traceable math — not an LLM. Gemini adds narrative *on top of* those real numbers and always has a deterministic, real-data-derived fallback if it's unconfigured or fails.
- **Credential-gated features degrade honestly.** OpenAI/Gemini, news, email, and billing all follow the same pattern: interface → "Unavailable" implementation → single factory function. A missing credential means an explicit disabled state in the UI, never a silent fake.

## Project Docs

- [`PROJECT_CONTEXT.md`](PROJECT_CONTEXT.md) — architecture and current state
- [`PROJECT_ROADMAP.md`](PROJECT_ROADMAP.md) — feature roadmap and sprint history
- [`docs/INTEGRATIONS.md`](docs/INTEGRATIONS.md) — external service integration pattern
- [`docs/AI_INTEGRATION.md`](docs/AI_INTEGRATION.md) — Gemini provider architecture, prompt/context builders, caching, rate limiting
- [`docs/API.md`](docs/API.md) — API route reference
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — Docker/Vercel deployment guide
