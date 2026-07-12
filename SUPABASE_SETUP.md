# Supabase Authentication Setup

## Required environment variables

Copy `.env.example` to `.env.local` and set:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_SITE_URL`

Use the Supabase publishable key, not the service-role key. Boss AI does not require a service-role key for the authentication flows in this sprint.

## Database migration

Apply the migrations in filename order through the Supabase CLI or SQL editor. They create profiles, portfolios, positions, watchlists, default-record triggers, and owner-only Row Level Security policies.

## Authentication settings

In Supabase Authentication:

1. Enable Email and Password authentication.
2. Keep email confirmation enabled for production.
3. Set the Site URL to the production Boss AI URL.
4. Add exact redirect URLs for local, preview, and production environments.

Required callback patterns include:

- `http://localhost:3000/auth/callback`
- `https://your-production-domain.com/auth/callback`

Preview deployment URLs should be restricted to approved patterns. Avoid broad production wildcards.

## Email delivery

Supabase's default email sender is being used temporarily for development and is heavily restricted. Configure a custom SMTP provider before production. Test both confirmation and recovery templates after configuring the production Site URL and redirects.

## Protected routes

The request proxy refreshes sessions and redirects anonymous requests for:

- `/dashboard`
- `/portfolio`
- `/settings`

Each protected route also validates the user on the server. The proxy is an early redirect layer, not the final authorization boundary.

## Verification checklist

- Register and receive a confirmation email.
- Confirm the account and arrive at `/dashboard`.
- Sign in and sign out.
- Refresh a protected page and remain signed in.
- Request a password reset without revealing whether an account exists.
- Open the recovery email, set a new password, and sign in with it.
- Verify anonymous users cannot open protected routes.
- Verify two users can access only their own `profiles` rows.
