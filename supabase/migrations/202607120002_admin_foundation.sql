alter table public.profiles
add column if not exists role text not null default 'user'
check (role in ('user', 'admin'));

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create policy "Admins can read profiles"
on public.profiles for select
to authenticated
using (public.is_admin());

create or replace function public.admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'users', (select count(*) from auth.users),
    'confirmed_users', (select count(*) from auth.users where email_confirmed_at is not null),
    'watchlist_items', (select count(*) from public.watchlist_items),
    'portfolio_positions', (select count(*) from public.portfolio_positions),
    'portfolios', (select count(*) from public.portfolios)
  );
end;
$$;

revoke all on function public.is_admin() from public, anon;
revoke all on function public.admin_dashboard_stats() from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.admin_dashboard_stats() to authenticated;
