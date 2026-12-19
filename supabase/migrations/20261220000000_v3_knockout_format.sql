-- =============================================================
-- Klasemenku v3.0 — Format Turnamen: Grup & Knockout
-- Lihat PRD-v3.md bagian 3
-- =============================================================

-- 1. Tambah kolom format & knockout_size di tournaments
alter table public.tournaments
  add column if not exists format text not null default 'group'
    check (format in ('group', 'knockout')),
  add column if not exists knockout_size smallint
    check (knockout_size is null or knockout_size in (2, 4, 8, 16));

-- 2. Tambah kolom stage, penalti, dan relasi bracket di matches
alter table public.matches
  add column if not exists stage text not null default 'group'
    check (stage in ('group', 'knockout')),
  add column if not exists home_penalties smallint
    check (home_penalties is null or home_penalties >= 0),
  add column if not exists away_penalties smallint
    check (away_penalties is null or away_penalties >= 0),
  add column if not exists bracket_position smallint
    check (bracket_position is null or bracket_position > 0),
  add column if not exists next_match_id uuid
    references public.matches (id) on delete set null,
  add column if not exists next_match_slot text
    check (next_match_slot is null or next_match_slot in ('home', 'away'));

-- 3. Izinkan home_player_id & away_player_id bernilai NULL untuk slot TBD di knockout
alter table public.matches
  alter column home_player_id drop not null,
  alter column away_player_id drop not null;

-- Perbarui constraint pemain agar aman untuk TBD knockout tapi tetap ketat di group
alter table public.matches
  drop constraint if exists matches_different_players;

alter table public.matches
  add constraint matches_different_players check (
    home_player_id is null
    or away_player_id is null
    or home_player_id <> away_player_id
  );

alter table public.matches
  drop constraint if exists matches_group_requires_players;

alter table public.matches
  add constraint matches_group_requires_players check (
    stage <> 'group'
    or (home_player_id is not null and away_player_id is not null)
  );

alter table public.matches
  drop constraint if exists matches_penalties_pair;

alter table public.matches
  add constraint matches_penalties_pair check (
    (home_penalties is null and away_penalties is null)
    or (home_penalties is not null and away_penalties is not null and home_penalties <> away_penalties)
  );

create index if not exists matches_stage_round_idx
  on public.matches (tournament_id, stage, round, bracket_position);
