-- =============================================================
-- Klasemenku v2.0 — Multi-User & Private RLS Migration
-- Lihat PRD-v2.md bagian 4
-- =============================================================

-- 1. Tambah kolom owner_id ke players
alter table public.players
  add column if not exists owner_id uuid references auth.users (id) on delete cascade default auth.uid();

-- 2. Backfill data v1 (milik akun admin pertama yang terdaftar) agar 0 data hilang
do $$
declare
  first_user_id uuid;
begin
  select id into first_user_id
  from auth.users
  order by created_at asc
  limit 1;

  if first_user_id is not null then
    update public.players
      set owner_id = first_user_id
      where owner_id is null;

    update public.tournaments
      set created_by = first_user_id
      where created_by is null;
  end if;
end $$;

-- 3. Wajibkan owner_id & created_by terisi
alter table public.players
  alter column owner_id set not null;

alter table public.tournaments
  alter column created_by set not null;

-- 4. Ubah unique index nama pemain dari global menjadi per-user
drop index if exists public.players_name_unique_ci;
create unique index if not exists players_owner_name_unique_ci
  on public.players (owner_id, lower(trim(name)));

create index if not exists players_owner_idx
  on public.players (owner_id);

create index if not exists tournaments_owner_date_idx
  on public.tournaments (created_by, date desc);

-- 5. Cabut akses anon & ganti seluruh RLS policy menjadi per-user (auth.uid())
revoke all on public.players, public.tournaments, public.tournament_players, public.matches from anon;

do $$
declare
  t text;
begin
  foreach t in array array['players', 'tournaments', 'tournament_players', 'matches'] loop
    execute format('drop policy if exists "%1$s_select_public" on public.%1$I', t);
    execute format('drop policy if exists "%1$s_write_admin" on public.%1$I', t);
    execute format('drop policy if exists "%1$s_owner_all" on public.%1$I', t);
  end loop;
end $$;

-- players: hanya pemilik
create policy "players_owner_all"
  on public.players
  for all
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- tournaments: hanya pemilik
create policy "tournaments_owner_all"
  on public.tournaments
  for all
  to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());

-- tournament_players: hanya jika turnamen milik user
create policy "tournament_players_owner_all"
  on public.tournament_players
  for all
  to authenticated
  using (
    exists (
      select 1 from public.tournaments t
      where t.id = tournament_id and t.created_by = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.tournaments t
      where t.id = tournament_id and t.created_by = auth.uid()
    )
  );

-- matches: hanya jika turnamen milik user
create policy "matches_owner_all"
  on public.matches
  for all
  to authenticated
  using (
    exists (
      select 1 from public.tournaments t
      where t.id = tournament_id and t.created_by = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.tournaments t
      where t.id = tournament_id and t.created_by = auth.uid()
    )
  );

grant select, insert, update, delete
  on public.players, public.tournaments, public.tournament_players, public.matches
  to authenticated;
