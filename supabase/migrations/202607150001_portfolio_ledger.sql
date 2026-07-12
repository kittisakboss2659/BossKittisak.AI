-- Sprint 7: immutable transaction ledger. This is additive — the existing
-- portfolio_positions table (manual quick-entry) is untouched and keeps working
-- exactly as before. This ledger is a separate, deeper capability: holdings,
-- cost basis, and realized/unrealized return are computed FROM these rows
-- (see lib/portfolio-ledger.ts), not stored directly.
create table if not exists public.portfolio_transactions (
  id uuid primary key default gen_random_uuid(),
  portfolio_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  symbol text not null check (char_length(symbol) between 1 and 32),
  name text not null check (char_length(name) between 1 and 120),
  asset_type text not null default 'unknown' check (char_length(asset_type) between 1 and 40),
  transaction_type text not null check (transaction_type in ('buy', 'sell', 'deposit', 'withdrawal', 'fee', 'dividend', 'split')),
  quantity_delta numeric(30, 10) not null default 0 check (quantity_delta >= 0),
  price numeric(30, 10) not null default 0 check (price >= 0),
  fee numeric(30, 10) not null default 0 check (fee >= 0),
  cash_delta numeric(30, 10) not null,
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  occurred_at timestamptz not null default timezone('utc', now()),
  notes text check (char_length(notes) <= 500),
  created_at timestamptz not null default timezone('utc', now()),
  foreign key (portfolio_id, user_id)
    references public.portfolios (id, user_id)
    on delete cascade
);

alter table public.portfolio_transactions enable row level security;

drop policy if exists "Users can read their own transactions" on public.portfolio_transactions;
create policy "Users can read their own transactions"
on public.portfolio_transactions for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own transactions" on public.portfolio_transactions;
create policy "Users can insert their own transactions"
on public.portfolio_transactions for insert
to authenticated
with check ((select auth.uid()) = user_id);

-- Deliberately no update/delete policy: the ledger is append-only by design.
-- Mistakes are corrected with an offsetting entry (e.g. an opposite buy/sell,
-- documented via `notes`), matching standard immutable-ledger practice.

grant select, insert on public.portfolio_transactions to authenticated;

create index if not exists portfolio_transactions_user_id_idx on public.portfolio_transactions (user_id);
create index if not exists portfolio_transactions_portfolio_symbol_idx on public.portfolio_transactions (portfolio_id, symbol, occurred_at);
