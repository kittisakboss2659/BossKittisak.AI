# API Reference

All routes live under `app/api/`. Response bodies are JSON. Protected routes
return `401 {"error": "Authentication required."}` for an unauthenticated
caller (`lib/auth/api.ts`); admin/super-admin routes return `403` for a
signed-in caller lacking the role (`lib/auth/rbac.ts`).

## Public (no auth required)

| Route | Method | Notes |
|---|---|---|
| `/api/health` | GET | Liveness only. Always fast, checks nothing external. |
| `/api/ready` | GET | Readiness — verifies Supabase reachability. 503 if not ready. |
| `/api/markets` | GET | Real market data (CoinGecko/Yahoo), 30s cache. |
| `/api/scanner` | GET | Deterministic ranked scan of the tracked asset universe. |
| `/api/ai-picks` | GET | Deterministic top picks with reasoning. |
| `/api/asset-analysis` | GET | Full Asset Analysis payload (Boss Score, AI narrative or deterministic fallback, news, related assets). |
| `/api/analysis/search` | GET | Symbol/name search over the tracked universe. |
| `/api/ai-chat` | POST | Boss AI Chat. `{message, history}` → `{text, available, provider}`. Rate-limited: 10 req/60s per caller (user ID if signed in, else IP). Portfolio-grounded answers only when signed in. |
| `/api/auth/{login,register,logout,forgot,reset,session}` | POST/GET | Supabase Auth flows. |

## Authenticated (any signed-in user)

| Route | Method | Notes |
|---|---|---|
| `/api/profile` | GET/PATCH | Own profile. |
| `/api/portfolio` | GET/POST/DELETE | Quick-entry portfolio positions. |
| `/api/portfolio/transactions` | GET/POST | Immutable transaction ledger — append-only, no PATCH/DELETE by design. |
| `/api/portfolio/holdings` | GET | Computed holdings + live pricing + advisor (deterministic statements + AI narrative). |
| `/api/portfolio/advisor` | GET | Advisor only, same computation as `/holdings`. |
| `/api/portfolio/import` | POST | CSV import into the ledger. Zod-validated, 200KB cap. |
| `/api/watchlist` | GET/POST/DELETE | |
| `/api/alerts` | GET/POST/DELETE | Alert rule CRUD. No delivery job runs yet — see `docs/INTEGRATIONS.md`. |
| `/api/dashboard/user-data` | GET | Aggregated dashboard summary. |

## Super Admin only

| Route | Method | Notes |
|---|---|---|
| `/api/admin/stats` | GET | Platform-wide counts (`requireAdminApi` — `admin` or `super_admin`). |
| `/api/admin/integrations` | GET | Live configured/not-configured status for every credential-gated integration. |
| `/api/admin/ai-settings` | GET | Gemini config status, real request/error/token counters, cache stats, recent activity. |

## Error shape

Every non-2xx response is `{"error": "<message>"}`. Validation failures
(Zod) return `400`; unexpected server errors return `500` via
`databaseError()` (`lib/auth/api.ts`) — never a stack trace or raw exception
message.
