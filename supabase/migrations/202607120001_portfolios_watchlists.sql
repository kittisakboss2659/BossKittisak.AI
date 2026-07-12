create table if not exists public.watchlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null default 'My Watchlist' check (char_length(name) between 1 and 80),
  is_default boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (id, user_id)
);

create unique index if not exists watchlists_one_default_per_user
on public.watchlists (user_id)
where is_default;

create table if not exists public.watchlist_items (
  id uuid primary key default gen_random_uuid(),
  watchlist_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  symbol text not null check (char_length(symbol) between 1 and 32),
  name text not null check (char_length(name) between 1 and 120),
  asset_type text not null default 'unknown' check (char_length(asset_type) between 1 and 40),
  last_price_text text check (char_length(last_price_text) <= 40),
  created_at timestamptz not null default timezone('utc', now()),
  foreign key (watchlist_id, user_id)
    references public.watchlists (id, user_id)
    on delete cascade,
  unique (watchlist_id, symbol)
);

create table if not exists public.portfolios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null default 'Main Portfolio' check (char_length(name) between 1 and 80),
  base_currency text not null default 'USD' check (base_currency ~ '^[A-Z]{3}$'),
  is_default boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (id, user_id)
);

create unique index if not exists portfolios_one_default_per_user
on public.portfolios (user_id)
where is_default;

create table if not exists public.portfolio_positions (
  id uuid primary key default gen_random_uuid(),
  portfolio_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  symbol text not null check (char_length(symbol) between 1 and 32),
  name text not null check (char_length(name) between 1 and 120),
  asset_type text not null default 'unknown' check (char_length(asset_type) between 1 and 40),
  quantity numeric(30, 10) not null check (quantity > 0),
  average_cost numeric(30, 10) not null check (average_cost >= 0),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  foreign key (portfolio_id, user_id)
    references public.portfolios (id, user_id)
    on delete cascade,
  unique (portfolio_id, symbol)
);

alter table public.watchlists enable row level security;
alter table public.watchlist_items enable row level security;
alter table public.portfolios enable row level security;
alter table public.portfolio_positions enable row level security;

create policy "Users manage their own watchlists"
on public.watchlists for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users manage their own watchlist items"
on public.watchlist_items for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users manage their own portfolios"
on public.portfolios for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users manage their own portfolio positions"
on public.portfolio_positions for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.watchlists to authenticated;
grant select, insert, update, delete on public.watchlist_items to authenticated;
grant select, insert, update, delete on public.portfolios to authenticated;
grant select, insert, update, delete on public.portfolio_positions to authenticated;

create index if not exists watchlist_items_user_id_idx on public.watchlist_items (user_id);
create index if not exists portfolio_positions_user_id_idx on public.portfolio_positions (user_id);

drop trigger if exists watchlists_set_updated_at on public.watchlists;
create trigger watchlists_set_updated_at
  before update on public.watchlists
  for each row execute procedure public.set_updated_at();

drop trigger if exists portfolios_set_updated_at on public.portfolios;
create trigger portfolios_set_updated_at
  before update on public.portfolios
  for each row execute procedure public.set_updated_at();

drop trigger if exists portfolio_positions_set_updated_at on public.portfolio_positions;
create trigger portfolio_positions_set_updated_at
  before update on public.portfolio_positions
  for each row execute procedure public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), '')
  )
  on conflict (id) do nothing;

  insert into public.watchlists (user_id, name, is_default)
  values (new.id, 'My Watchlist', true);

  insert into public.portfolios (user_id, name, base_currency, is_default)
  values (new.id, 'Main Portfolio', 'USD', true);

  return new;
end;
$$;

insert into public.watchlists (user_id, name, is_default)
select users.id, 'My Watchlist', true
from auth.users as users
where not exists (
  select 1 from public.watchlists where watchlists.user_id = users.id
);

insert into public.portfolios (user_id, name, base_currency, is_default)
select users.id, 'Main Portfolio', 'USD', true
from auth.users as users
where not exists (
  select 1 from public.portfolios where portfolios.user_id = users.id
);
