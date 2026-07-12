# Deploy Checklist — BossKittisak.AI

Use this immediately before and during a deployment. For the one-time verification that produced this checklist, see `RELEASE_CHECKLIST.md`.

## 1. Required Environment Variables

| Variable | Required | Effect if missing |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | **Yes** | App throws on boot in production (`lib/env-validation.ts`) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | **Yes** | App throws on boot in production |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Falls back to `http://localhost:3000` for email redirect construction — set to your real domain |

## 2. Optional Environment Variables (each degrades gracefully if unset)

| Variable | Unlocks | Current status in this environment |
|---|---|---|
| `GEMINI_API_KEY` | Gemini-backed Asset narratives, Boss AI Chat, Portfolio AI Advisor | Not set — all three run on their tested deterministic fallback |
| `NEWS_API_KEY` | Real news headlines + Gemini summarization/sentiment | Not set — News shows an honest "unavailable" state |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | Alert delivery emails (not Supabase Auth's own emails, which are separate) | Not set |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Billing/subscriptions | Not set |
| `SENTRY_DSN` (or equivalent) | Error monitoring | Not set — wiring point exists, commented out in `instrumentation.ts` |

**Never** set a Supabase service-role key under a `NEXT_PUBLIC_` prefix — `lib/env-validation.ts` throws immediately on boot if it detects this misconfiguration.

## 3. Database

All migrations in `supabase/migrations/` must be applied in filename order via the Supabase SQL Editor before first deploy. As of this checklist, all are confirmed applied to the environment's connected project — re-verify against **your** target project with:

```bash
curl -s "$NEXT_PUBLIC_SUPABASE_URL/rest/v1/boss_score_snapshots?select=*&limit=1" \
  -H "apikey: $NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY" \
  -H "Authorization: Bearer $NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
```
A `200` (even with an empty array) means the table exists; a `404` means that migration hasn't been applied to that project yet.

## 4. Pre-Deploy Commands

Run all four, in order, and confirm each is clean:

```bash
npm run typecheck
npm run lint
npm test          # vitest — unit tests
npm run test:e2e  # playwright — e2e tests
npm run build
```

## 5. Vercel Deploy Steps

1. Connect the Git repository to a Vercel project.
2. Vercel auto-detects `vercel.json` (`framework: nextjs`, region `sin1` — change if your users are elsewhere than Southeast Asia).
3. Set every variable from §1 and any wanted from §2 in the Vercel project's Environment Variables settings.
4. Deploy. Vercel runs `npm ci` then `npm run build` automatically.
5. After deploy, hit `https://<your-domain>/api/health` (expect `{"status":"ok",...}`) and `/api/ready` (expect `{"status":"ready","checks":{"envConfig":"ok","supabase":"ok"}}`).

## 6. Docker Deploy Steps (alternative to Vercel)

```bash
docker compose build
docker compose up -d
curl http://localhost:3000/api/health
curl http://localhost:3000/api/ready
```
Runtime secrets are injected as container environment variables at `up` time — never baked into the image. See `docs/DEPLOYMENT.md` for full detail.

## 7. Post-Deploy Smoke Test

- [ ] `/` loads, no console errors
- [ ] `/login`, `/register`, `/forgot-password` load
- [ ] `/markets`, `/scanner`, `/ai-picks`, `/analysis` load with real live data (allow a few seconds — upstream providers occasionally rate-limit; the app must show "Data unavailable", never fake data, if so)
- [ ] `/dashboard`, `/portfolio`, `/settings`, `/admin` redirect an anonymous visitor to `/login`
- [ ] Register a real test account, confirm email (if Supabase email confirmation is enabled), log in, log out
- [ ] `/admin/integrations` and `/admin/ai-settings` (as a real `super_admin`) show correct configured/not-configured status for every optional integration
- [ ] Security headers present: `curl -I https://<your-domain>/` and check for `Content-Security-Policy`, `X-Frame-Options`, etc.
