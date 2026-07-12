-- Schema-only preparation for two credential-blocked roadmap items:
-- Sprint 9 (Alerts) and Sprint 10 (Billing). No business logic, no seeded
-- plans/prices, no fabricated data — these tables exist so the moment a
-- payment processor / delivery provider is configured, the application layer
-- has somewhere real to read and write, without another migration.

-- ---------------------------------------------------------------------------
-- Sprint 10: Billing & Subscriptions
-- ---------------------------------------------------------------------------
create table if not exists public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (char_length(slug) between 1 and 40),
  name text not null check (char_length(name) between 1 and 80),
  price_cents integer not null check (price_cents >= 0),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  billing_interval text not null check (billing_interval in ('month', 'year')),
  features jsonb not null default '[]'::jsonb,
  is_active boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.subscription_plans enable row level security;

-- Plans are public read (needed to render pricing) once an admin activates
-- one; nobody can write except through the service layer / super_admin.
drop policy if exists "Anyone can read active plans" on public.subscription_plans;
create policy "Anyone can read active plans"
on public.subscription_plans for select
to authenticated, anon
using (is_active);

drop policy if exists "Super admins manage plans" on public.subscription_plans;
create policy "Super admins manage plans"
on public.subscription_plans for all
to authenticated
using (public.is_super_admin())
with check (public.is_super_admin());

create table if not exists public.user_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_id uuid not null references public.subscription_plans (id),
  status text not null default 'inactive' check (status in ('inactive', 'active', 'past_due', 'canceled')),
  billing_provider text,
  external_subscription_id text,
  current_period_end timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id)
);

alter table public.user_subscriptions enable row level security;

drop policy if exists "Users can read their own subscription" on public.user_subscriptions;
create policy "Users can read their own subscription"
on public.user_subscriptions for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Super admins manage subscriptions" on public.user_subscriptions;
create policy "Super admins manage subscriptions"
on public.user_subscriptions for all
to authenticated
using (public.is_super_admin())
with check (public.is_super_admin());

-- No insert/update policy for regular users: subscriptions are only ever
-- written by the (not-yet-built) billing webhook handler running with
-- elevated privileges, once a payment processor is configured.

drop trigger if exists user_subscriptions_set_updated_at on public.user_subscriptions;
create trigger user_subscriptions_set_updated_at
  before update on public.user_subscriptions
  for each row execute procedure public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Sprint 9: Alerts
-- ---------------------------------------------------------------------------
create table if not exists public.alert_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  symbol text not null check (char_length(symbol) between 1 and 32),
  condition_type text not null check (condition_type in ('price_above', 'price_below', 'change_percent_above', 'change_percent_below', 'boss_score_above', 'boss_score_below', 'risk_above')),
  threshold numeric(30, 10) not null,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.alert_rules enable row level security;

drop policy if exists "Users manage their own alert rules" on public.alert_rules;
create policy "Users manage their own alert rules"
on public.alert_rules for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop trigger if exists alert_rules_set_updated_at on public.alert_rules;
create trigger alert_rules_set_updated_at
  before update on public.alert_rules
  for each row execute procedure public.set_updated_at();

create table if not exists public.alert_deliveries (
  id uuid primary key default gen_random_uuid(),
  alert_rule_id uuid not null references public.alert_rules (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  channel text not null default 'email' check (channel in ('email')),
  status text not null check (status in ('pending', 'sent', 'failed')),
  detail text,
  triggered_at timestamptz not null default timezone('utc', now())
);

alter table public.alert_deliveries enable row level security;

drop policy if exists "Users can read their own alert deliveries" on public.alert_deliveries;
create policy "Users can read their own alert deliveries"
on public.alert_deliveries for select
to authenticated
using ((select auth.uid()) = user_id);

-- No client insert/update policy: delivery rows are written only by the
-- (not-yet-built) background evaluator running with elevated privileges,
-- once SMTP is configured and the evaluation job exists.

grant select on public.subscription_plans to authenticated, anon;
grant select on public.user_subscriptions to authenticated;
grant select, insert, update, delete on public.alert_rules to authenticated;
grant select on public.alert_deliveries to authenticated;

create index if not exists user_subscriptions_user_id_idx on public.user_subscriptions (user_id);
create index if not exists alert_rules_user_id_idx on public.alert_rules (user_id);
create index if not exists alert_deliveries_user_id_idx on public.alert_deliveries (user_id, triggered_at desc);
