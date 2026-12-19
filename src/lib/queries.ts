import { createClient } from "@/lib/supabase/server";
import { getKnockoutChampion } from "./bracket";
import { getCurrentMonthKey, getMonthDateRange, isValidMonthKey } from "./format";
import {
  calculateMonthlyStandings,
  calculatePlayerProfile,
  calculateStandings,
  isMatchPlayed,
} from "./standings";
import type {
  Match,
  MonthlyRecapData,
  Player,
  PlayerProfileData,
  Tournament,
  TournamentDetail,
  TournamentSummary,
} from "./types";

const TOURNAMENT_SELECT = "id, title, date, status, format, knockout_size, created_by, created_at";
const MATCH_SELECT =
  "id, tournament_id, home_player_id, away_player_id, home_score, away_score, home_penalties, away_penalties, stage, round, bracket_position, next_match_id, next_match_slot, played_at, created_at";

export async function getPlayers(includeInactive = true): Promise<Player[]> {
  const supabase = await createClient();
  let query = supabase
    .from("players")
    .select("id, name, nickname, is_active, created_at")
    .order("is_active", { ascending: false })
    .order("name", { ascending: true });

  if (!includeInactive) {
    query = query.eq("is_active", true);
  }

  const { data, error } = await query;
  if (error) throw new Error(`Gagal memuat pemain: ${error.message}`);
  return (data ?? []) as Player[];
}

export async function getTournamentSummaries(): Promise<TournamentSummary[]> {
  const supabase = await createClient();

  const [tournamentsRes, participantsRes, matchesRes, playersRes] = await Promise.all([
    supabase
      .from("tournaments")
      .select(TOURNAMENT_SELECT)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase.from("tournament_players").select("tournament_id, player_id"),
    supabase.from("matches").select(MATCH_SELECT),
    supabase.from("players").select("id, name, nickname, is_active, created_at"),
  ]);

  if (tournamentsRes.error) throw new Error(tournamentsRes.error.message);
  if (participantsRes.error) throw new Error(participantsRes.error.message);
  if (matchesRes.error) throw new Error(matchesRes.error.message);
  if (playersRes.error) throw new Error(playersRes.error.message);

  const playerMap = new Map<string, Player>();
  for (const p of (playersRes.data ?? []) as Player[]) {
    playerMap.set(p.id, p);
  }

  const playersByTournament = new Map<string, Player[]>();
  for (const row of participantsRes.data ?? []) {
    const p = playerMap.get(row.player_id);
    if (!p) continue;
    const arr = playersByTournament.get(row.tournament_id) ?? [];
    arr.push(p);
    playersByTournament.set(row.tournament_id, arr);
  }

  const matchesByTournament = new Map<string, Match[]>();
  for (const m of (matchesRes.data ?? []) as Match[]) {
    const arr = matchesByTournament.get(m.tournament_id) ?? [];
    arr.push(m);
    matchesByTournament.set(m.tournament_id, arr);
  }

  return ((tournamentsRes.data ?? []) as Tournament[]).map((t) => {
    const tPlayers = playersByTournament.get(t.id) ?? [];
    const tMatches = matchesByTournament.get(t.id) ?? [];
    const playedCount = tMatches.filter(isMatchPlayed).length;
    const standings = calculateStandings(tPlayers, tMatches);
    const knockoutChamp =
      t.format === "knockout" ? getKnockoutChampion(tMatches, tPlayers) : null;
    const topPlayer = playedCount > 0 && standings[0] ? standings[0].player.name : null;

    return {
      ...t,
      playerCount: tPlayers.length,
      playedMatchCount: playedCount,
      totalMatchCount: tMatches.length,
      leaderName: t.format === "knockout" ? knockoutChamp?.name ?? null : topPlayer,
      championName:
        t.format === "knockout"
          ? knockoutChamp?.name ?? null
          : t.status === "completed"
            ? topPlayer
            : null,
    };
  });
}

export async function getTournamentDetail(id: string): Promise<TournamentDetail | null> {
  const supabase = await createClient();

  const { data: tournament, error: tError } = await supabase
    .from("tournaments")
    .select(TOURNAMENT_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (tError) throw new Error(tError.message);
  if (!tournament) return null;

  const [tpRes, matchesRes] = await Promise.all([
    supabase
      .from("tournament_players")
      .select("player_id, players(id, name, nickname, is_active, created_at)")
      .eq("tournament_id", id),
    supabase
      .from("matches")
      .select(MATCH_SELECT)
      .eq("tournament_id", id)
      .order("round", { ascending: true, nullsFirst: false })
      .order("bracket_position", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: true }),
  ]);

  if (tpRes.error) throw new Error(tpRes.error.message);
  if (matchesRes.error) throw new Error(matchesRes.error.message);

  const players: Player[] = [];
  for (const row of tpRes.data ?? []) {
    const p = Array.isArray(row.players) ? row.players[0] : row.players;
    if (p) players.push(p as Player);
  }
  players.sort((a, b) => a.name.localeCompare(b.name, "id"));

  const matches = (matchesRes.data ?? []) as Match[];
  const standings = calculateStandings(players, matches);

  return {
    tournament: tournament as Tournament,
    players,
    matches,
    standings,
  };
}

export async function getMonthlyRecapData(requestedMonth?: string): Promise<MonthlyRecapData> {
  const supabase = await createClient();

  // Ambil daftar semua bulan yang memiliki turnamen untuk dropdown
  const { data: allDates, error: datesError } = await supabase
    .from("tournaments")
    .select("date")
    .order("date", { ascending: false });

  if (datesError) throw new Error(datesError.message);

  const currentMonth = getCurrentMonthKey();

  const monthSet = new Set<string>([currentMonth]);
  for (const row of allDates ?? []) {
    if (typeof row.date === "string" && row.date.length >= 7) {
      monthSet.add(row.date.slice(0, 7));
    }
  }
  const availableMonths = Array.from(monthSet).sort((a, b) => b.localeCompare(a));

  const month = isValidMonthKey(requestedMonth) ? requestedMonth : currentMonth;
  if (!availableMonths.includes(month)) {
    availableMonths.push(month);
    availableMonths.sort((a, b) => b.localeCompare(a));
  }

  const { start, end } = getMonthDateRange(month);

  const { data: tournamentsData, error: tError } = await supabase
    .from("tournaments")
    .select(TOURNAMENT_SELECT)
    .gte("date", start)
    .lte("date", end)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  if (tError) throw new Error(tError.message);

  const tournaments = (tournamentsData ?? []) as Tournament[];
  if (tournaments.length === 0) {
    return {
      month,
      availableMonths,
      tournaments: [],
      standings: [],
      highlights: {
        bestPlayer: null,
        mostTitles: null,
        topScorer: null,
        mostConceded: null,
      },
      totalMatchesPlayed: 0,
    };
  }

  const tournamentIds = tournaments.map((t) => t.id);

  const [tpRes, matchesRes] = await Promise.all([
    supabase
      .from("tournament_players")
      .select("tournament_id, players(id, name, nickname, is_active, created_at)")
      .in("tournament_id", tournamentIds),
    supabase.from("matches").select(MATCH_SELECT).in("tournament_id", tournamentIds),
  ]);

  if (tpRes.error) throw new Error(tpRes.error.message);
  if (matchesRes.error) throw new Error(matchesRes.error.message);

  const playersByTournament = new Map<string, Player[]>();
  for (const row of tpRes.data ?? []) {
    const p = Array.isArray(row.players) ? row.players[0] : row.players;
    if (!p) continue;
    const arr = playersByTournament.get(row.tournament_id) ?? [];
    arr.push(p as Player);
    playersByTournament.set(row.tournament_id, arr);
  }

  const matchesByTournament = new Map<string, Match[]>();
  for (const m of (matchesRes.data ?? []) as Match[]) {
    const arr = matchesByTournament.get(m.tournament_id) ?? [];
    arr.push(m);
    matchesByTournament.set(m.tournament_id, arr);
  }

  const { standings, highlights, totalMatchesPlayed } = calculateMonthlyStandings({
    tournaments,
    playersByTournament,
    matchesByTournament,
  });

  const tournamentSummaries: TournamentSummary[] = tournaments.map((t) => {
    const tPlayers = playersByTournament.get(t.id) ?? [];
    const tMatches = matchesByTournament.get(t.id) ?? [];
    const playedCount = tMatches.filter(isMatchPlayed).length;
    const tStandings = calculateStandings(tPlayers, tMatches);
    const knockoutChamp =
      t.format === "knockout" ? getKnockoutChampion(tMatches, tPlayers) : null;
    const topPlayer = playedCount > 0 && tStandings[0] ? tStandings[0].player.name : null;

    return {
      ...t,
      playerCount: tPlayers.length,
      playedMatchCount: playedCount,
      totalMatchCount: tMatches.length,
      leaderName: t.format === "knockout" ? knockoutChamp?.name ?? null : topPlayer,
      championName:
        t.format === "knockout"
          ? knockoutChamp?.name ?? null
          : t.status === "completed"
            ? topPlayer
            : null,
    };
  });

  return {
    month,
    availableMonths,
    tournaments: tournamentSummaries,
    standings,
    highlights,
    totalMatchesPlayed,
  };
}

export async function getPlayerProfile(playerId: string): Promise<PlayerProfileData | null> {
  const supabase = await createClient();

  const { data: player, error: pError } = await supabase
    .from("players")
    .select("id, name, nickname, is_active, created_at")
    .eq("id", playerId)
    .maybeSingle();

  if (pError) throw new Error(pError.message);
  if (!player) return null;

  const [tournamentsRes, tpRes, matchesRes, allPlayersRes] = await Promise.all([
    supabase
      .from("tournaments")
      .select(TOURNAMENT_SELECT)
      .order("date", { ascending: false }),
    supabase.from("tournament_players").select("tournament_id, player_id"),
    supabase.from("matches").select(MATCH_SELECT),
    supabase.from("players").select("id, name, nickname, is_active, created_at"),
  ]);

  if (tournamentsRes.error) throw new Error(tournamentsRes.error.message);
  if (tpRes.error) throw new Error(tpRes.error.message);
  if (matchesRes.error) throw new Error(matchesRes.error.message);
  if (allPlayersRes.error) throw new Error(allPlayersRes.error.message);

  const allPlayersMap = new Map<string, Player>();
  for (const p of (allPlayersRes.data ?? []) as Player[]) {
    allPlayersMap.set(p.id, p);
  }

  const playersByTournament = new Map<string, Player[]>();
  for (const row of tpRes.data ?? []) {
    const p = allPlayersMap.get(row.player_id);
    if (!p) continue;
    const arr = playersByTournament.get(row.tournament_id) ?? [];
    arr.push(p);
    playersByTournament.set(row.tournament_id, arr);
  }

  const matchesByTournament = new Map<string, Match[]>();
  for (const m of (matchesRes.data ?? []) as Match[]) {
    const arr = matchesByTournament.get(m.tournament_id) ?? [];
    arr.push(m);
    matchesByTournament.set(m.tournament_id, arr);
  }

  return calculatePlayerProfile({
    player: player as Player,
    tournaments: (tournamentsRes.data ?? []) as Tournament[],
    playersByTournament,
    matchesByTournament,
    allPlayersMap,
  });
}

export async function getDashboardData(): Promise<{
  totalTournaments: number;
  featuredDetail: TournamentDetail | null;
  monthlyRecap: MonthlyRecapData;
}> {
  const supabase = await createClient();
  const currentMonth = getCurrentMonthKey();

  // 1x roundtrip paralel untuk seluruh data dashboard
  const [tournamentsRes, participantsRes, matchesRes, playersRes] = await Promise.all([
    supabase
      .from("tournaments")
      .select(TOURNAMENT_SELECT)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase.from("tournament_players").select("tournament_id, player_id"),
    supabase
      .from("matches")
      .select(MATCH_SELECT)
      .order("round", { ascending: true, nullsFirst: false })
      .order("bracket_position", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: true }),
    supabase.from("players").select("id, name, nickname, is_active, created_at"),
  ]);

  if (tournamentsRes.error) throw new Error(tournamentsRes.error.message);
  if (participantsRes.error) throw new Error(participantsRes.error.message);
  if (matchesRes.error) throw new Error(matchesRes.error.message);
  if (playersRes.error) throw new Error(playersRes.error.message);

  const tournaments = (tournamentsRes.data ?? []) as Tournament[];
  const playerMap = new Map<string, Player>();
  for (const p of (playersRes.data ?? []) as Player[]) {
    playerMap.set(p.id, p);
  }

  const playersByTournament = new Map<string, Player[]>();
  for (const row of participantsRes.data ?? []) {
    const p = playerMap.get(row.player_id);
    if (!p) continue;
    const arr = playersByTournament.get(row.tournament_id) ?? [];
    arr.push(p);
    playersByTournament.set(row.tournament_id, arr);
  }

  const matchesByTournament = new Map<string, Match[]>();
  for (const m of (matchesRes.data ?? []) as Match[]) {
    const arr = matchesByTournament.get(m.tournament_id) ?? [];
    arr.push(m);
    matchesByTournament.set(m.tournament_id, arr);
  }

  const featuredTournament =
    tournaments.find((t) => t.status === "ongoing") ?? tournaments[0] ?? null;

  let featuredDetail: TournamentDetail | null = null;
  if (featuredTournament) {
    const fPlayers = [...(playersByTournament.get(featuredTournament.id) ?? [])].sort((a, b) =>
      a.name.localeCompare(b.name, "id")
    );
    const fMatches = matchesByTournament.get(featuredTournament.id) ?? [];
    featuredDetail = {
      tournament: featuredTournament,
      players: fPlayers,
      matches: fMatches,
      standings: calculateStandings(fPlayers, fMatches),
    };
  }

  const { start, end } = getMonthDateRange(currentMonth);
  const monthTournaments = tournaments.filter((t) => t.date >= start && t.date <= end);

  const { standings, highlights, totalMatchesPlayed } = calculateMonthlyStandings({
    tournaments: monthTournaments,
    playersByTournament,
    matchesByTournament,
  });

  const monthSummaries: TournamentSummary[] = monthTournaments.map((t) => {
    const tPlayers = playersByTournament.get(t.id) ?? [];
    const tMatches = matchesByTournament.get(t.id) ?? [];
    const playedCount = tMatches.filter(isMatchPlayed).length;
    const tStandings = calculateStandings(tPlayers, tMatches);
    const knockoutChamp =
      t.format === "knockout" ? getKnockoutChampion(tMatches, tPlayers) : null;
    const topPlayer = playedCount > 0 && tStandings[0] ? tStandings[0].player.name : null;

    return {
      ...t,
      playerCount: tPlayers.length,
      playedMatchCount: playedCount,
      totalMatchCount: tMatches.length,
      leaderName: t.format === "knockout" ? knockoutChamp?.name ?? null : topPlayer,
      championName:
        t.format === "knockout"
          ? knockoutChamp?.name ?? null
          : t.status === "completed"
            ? topPlayer
            : null,
    };
  });

  return {
    totalTournaments: tournaments.length,
    featuredDetail,
    monthlyRecap: {
      month: currentMonth,
      availableMonths: [currentMonth],
      tournaments: monthSummaries,
      standings,
      highlights,
      totalMatchesPlayed,
    },
  };
}
