# Deployment Guide

## Prerequisites

- A Supabase project with every migration in `supabase/migrations/` applied
  (via the SQL Editor, in filename order — see `docs/INTEGRATIONS.md`).
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from
  that project.
- Optionally: `GEMINI_API_KEY` (see `docs/AI_INTEGRATION.md`), `NEWS_API_KEY`,
  SMTP credentials, Stripe credentials — every one of these degrades
  gracefully if omitted.

## Vercel (recommended)

1. Push this repository to a Git remote connected to Vercel.
2. Vercel auto-detects `vercel.json` (framework: `nextjs`, region `sin1` —
   change if your users are elsewhere).
3. Set environment variables in the Vercel project dashboard. Never commit
   `.env.local`.
4. Deploy — `next build` runs automatically. `output: "standalone"` in
   `next.config.ts` is ignored by Vercel (it uses its own build output); it
   only matters for the Docker path below.

## Docker (self-hosted)

```bash
docker compose build   # reads public env vars from your shell/.env for build args
docker compose up -d
curl http://localhost:3000/api/health   # liveness
curl http://localhost:3000/api/ready    # readiness — checks Supabase connectivity
```

Runtime secrets (`GEMINI_API_KEY`, `NEWS_API_KEY`, SMTP/Stripe vars) are
injected as real container environment variables at `docker compose up` time
— never baked into the image. See the `Dockerfile` for the 3-stage,
non-root-user build using Next.js's `output: "standalone"` mode.

## Health & readiness

- `GET /api/health` — liveness only, checks nothing external, always fast.
- `GET /api/ready` — readiness, verifies Supabase reachability. Returns 503
  if not ready.

## Environment validation

`instrumentation.ts` calls `validateProductionEnv()`
(`lib/env-validation.ts`) on every server boot: throws in production if a
required Supabase var is missing, and throws unconditionally if a
service-role key is ever found under a `NEXT_PUBLIC_` prefix (a classic
Supabase misconfiguration that would leak elevated privileges to the
browser).

## Security headers

Applied globally via `next.config.ts`: Content-Security-Policy (no
`unsafe-eval` in production), X-Content-Type-Options, X-Frame-Options,
Referrer-Policy, Permissions-Policy.

## Post-deploy checklist

- [ ] All migrations applied (`docs/INTEGRATIONS.md`)
- [ ] `npm run typecheck && npm run lint && npm test && npm run build` clean
- [ ] `/api/health` and `/api/ready` return 200
- [ ] `/admin/integrations` and `/admin/ai-settings` show the expected
      configured/not-configured state for each optional credential
- [ ] Security headers present on a live response (`curl -I` your deployed
      URL)
