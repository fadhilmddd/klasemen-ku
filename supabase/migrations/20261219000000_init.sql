-- =============================================================
-- Klasemenku — skema awal (MVP v1.0)
-- Lihat PRD.md bagian 8 (Arsitektur Teknis & Skema Database)
-- =============================================================

create extension if not exists "pgcrypto";

-- -------------------------------------------------------------
-- players: master daftar pemain
-- -------------------------------------------------------------
create table if not exists public.players (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(trim(name)) between 1 and 50),
  nickname    text check (nickname is null or char_length(trim(nickname)) between 1 and 20),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- nama unik tanpa peduli huruf besar/kecil ("Budi" = "budi")
create unique index if not exists players_name_unique_ci
  on public.players (lower(trim(name)));

-- -------------------------------------------------------------
-- tournaments: turnamen format grup
-- -------------------------------------------------------------
create table if not exists public.tournaments (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(trim(title)) between 1 and 100),
  date        date not null default current_date,
  status      text not null default 'ongoing' check (status in ('ongoing', 'completed')),
  created_by  uuid references auth.users (id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now()
);

create index if not exists tournaments_date_idx on public.tournaments (date desc);

-- -------------------------------------------------------------
-- tournament_players: peserta per turnamen
-- -------------------------------------------------------------
create table if not exists public.tournament_players (
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  player_id     uuid not null references public.players (id) on delete restrict,
  primary key (tournament_id, player_id)
);

create index if not exists tournament_players_player_idx on public.tournament_players (player_id);

-- -------------------------------------------------------------
-- matches: pertandingan (manual / hasil auto-generate)
-- -------------------------------------------------------------
create table if not exists public.matches (
  id              uuid primary key default gen_random_uuid(),
  tournament_id   uuid not null references public.tournaments (id) on delete cascade,
  home_player_id  uuid not null references public.players (id) on delete restrict,
  away_player_id  uuid not null references public.players (id) on delete restrict,
  home_score      smallint,
  away_score      smallint,
  round           smallint check (round is null or round > 0), -- null = match manual/bebas
  played_at       timestamptz,
  created_at      timestamptz not null default now(),

  constraint matches_different_players check (home_player_id <> away_player_id),
  -- skor diisi berpasangan & tidak boleh negatif
  constraint matches_score_pair check (
    (home_score is null and away_score is null)
    or (home_score >= 0 and away_score >= 0)
  ),
  -- pemain wajib terdaftar sebagai peserta turnamen tersebut
  constraint matches_home_is_participant foreign key (tournament_id, home_player_id)
    references public.tournament_players (tournament_id, player_id) on delete cascade,
  constraint matches_away_is_participant foreign key (tournament_id, away_player_id)
    references public.tournament_players (tournament_id, player_id) on delete cascade
);

create index if not exists matches_tournament_idx on public.matches (tournament_id);

-- -------------------------------------------------------------
-- Row Level Security
--   * Publik (anon) boleh membaca semua data (klasemen & rekap bisa di-share)
--   * Hanya admin yang login (authenticated) boleh mengubah data
--   * Matikan "Allow new users to sign up" di Supabase Auth setelah akun admin dibuat
-- -------------------------------------------------------------
alter table public.players            enable row level security;
alter table public.tournaments        enable row level security;
alter table public.tournament_players enable row level security;
alter table public.matches            enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array['players', 'tournaments', 'tournament_players', 'matches'] loop
    execute format('drop policy if exists "%1$s_select_public" on public.%1$I', t);
    execute format('drop policy if exists "%1$s_write_admin" on public.%1$I', t);

    execute format(
      'create policy "%1$s_select_public" on public.%1$I for select to anon, authenticated using (true)', t);
    execute format(
      'create policy "%1$s_write_admin" on public.%1$I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

grant select on public.players, public.tournaments, public.tournament_players, public.matches to anon;
grant select, insert, update, delete
  on public.players, public.tournaments, public.tournament_players, public.matches to authenticated;
