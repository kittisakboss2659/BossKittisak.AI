-- Expand role support to four tiers: user, premium, admin, super_admin.
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('user', 'premium', 'admin', 'super_admin'));

-- is_admin() now recognizes both admin and super_admin.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role in ('admin', 'super_admin')
  );
$$;

-- New: is_super_admin() for the highest privilege tier.
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'super_admin'
  );
$$;

revoke all on function public.is_super_admin() from public, anon;
grant execute on function public.is_super_admin() to authenticated;

-- Protect the role column: only super_admin may change any profile's role, and the
-- last remaining super_admin can never be demoted. `auth.uid()` is null for direct
-- SQL Editor / service-role connections (already-trusted operator context, no
-- PostgREST JWT), so those are intentionally exempt — this only gates requests made
-- through the app as an authenticated (non-super-admin) user.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if new.role is distinct from old.role then
    if auth.uid() is not null and not public.is_super_admin() then
      raise exception 'Only super_admin can change roles' using errcode = '42501';
    end if;

    if old.role = 'super_admin' and new.role <> 'super_admin' then
      if (select count(*) from public.profiles where role = 'super_admin' and id <> old.id) = 0 then
        raise exception 'Cannot demote the last super_admin' using errcode = '42501';
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role
  before update on public.profiles
  for each row execute procedure public.protect_profile_role();

-- Protect against deleting the last super_admin (applies regardless of caller).
create or replace function public.protect_super_admin_delete()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if old.role = 'super_admin' then
    if (select count(*) from public.profiles where role = 'super_admin' and id <> old.id) = 0 then
      raise exception 'Cannot delete the last super_admin' using errcode = '42501';
    end if;
  end if;

  return old;
end;
$$;

drop trigger if exists profiles_protect_super_admin_delete on public.profiles;
create trigger profiles_protect_super_admin_delete
  before delete on public.profiles
  for each row execute procedure public.protect_super_admin_delete();

-- Admins may manage (update the role of) ordinary users and premium members, but
-- not other admins or super_admins — only super_admin can touch those rows.
drop policy if exists "Admins manage non-privileged profiles" on public.profiles;
create policy "Admins manage non-privileged profiles"
on public.profiles for update
to authenticated
using (public.is_admin() and role not in ('admin', 'super_admin'))
with check (public.is_admin() and role not in ('admin', 'super_admin'));

-- Super admins may update any profile, including roles.
drop policy if exists "Super admins manage all profiles" on public.profiles;
create policy "Super admins manage all profiles"
on public.profiles for update
to authenticated
using (public.is_super_admin())
with check (public.is_super_admin());

-- Only super admins may delete a profile (e.g. removing an admin account). The
-- trigger above still blocks deleting the last remaining super_admin.
drop policy if exists "Super admins delete profiles" on public.profiles;
create policy "Super admins delete profiles"
on public.profiles for delete
to authenticated
using (public.is_super_admin());

-- Surface role distribution in the admin dashboard stats (additive, backward compatible).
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
    'portfolios', (select count(*) from public.portfolios),
    'admins', (select count(*) from public.profiles where role = 'admin'),
    'super_admins', (select count(*) from public.profiles where role = 'super_admin')
  );
end;
$$;
