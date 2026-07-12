-- Boss Score™ snapshot log: persists every computed score with its component
-- breakdown, source timestamp, and methodology version for traceability
-- (Sprint 5 requirement: "every score can be traced to component values,
-- source timestamps, and a methodology version").
create table if not exists public.boss_score_snapshots (
  id uuid primary key default gen_random_uuid(),
  symbol text not null check (char_length(symbol) between 1 and 32),
  category text not null check (char_length(category) between 1 and 40),
  score integer not null check (score between 0 and 100),
  confidence integer not null check (confidence between 0 and 100),
  risk integer not null check (risk between 0 and 100),
  methodology_version text not null check (char_length(methodology_version) between 1 and 20),
  components jsonb not null,
  computed_at timestamptz not null,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.boss_score_snapshots enable row level security;

-- Snapshots are internal audit/traceability data, not user data — readable by
-- admins and super_admins only.
drop policy if exists "Admins can read boss score snapshots" on public.boss_score_snapshots;
create policy "Admins can read boss score snapshots"
on public.boss_score_snapshots for select
to authenticated
using (public.is_admin());

-- No insert/update/delete policy is granted to any client role. Writes only
-- happen through this SECURITY DEFINER function, which runs with elevated
-- privileges regardless of the caller's own grants — the same pattern already
-- used by admin_dashboard_stats(). Both anonymous visitors and signed-in users
-- can trigger a snapshot (Asset Analysis is a public page), but neither can
-- write to the table directly.
create or replace function public.log_boss_score_snapshot(
  p_symbol text,
  p_category text,
  p_score integer,
  p_confidence integer,
  p_risk integer,
  p_methodology_version text,
  p_components jsonb,
  p_computed_at timestamptz
)
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.boss_score_snapshots
    (symbol, category, score, confidence, risk, methodology_version, components, computed_at)
  values
    (p_symbol, p_category, p_score, p_confidence, p_risk, p_methodology_version, p_components, p_computed_at);
end;
$$;

revoke all on function public.log_boss_score_snapshot(text, text, integer, integer, integer, text, jsonb, timestamptz) from public;
grant execute on function public.log_boss_score_snapshot(text, text, integer, integer, integer, text, jsonb, timestamptz) to authenticated, anon;

create index if not exists boss_score_snapshots_symbol_idx on public.boss_score_snapshots (symbol, computed_at desc);
