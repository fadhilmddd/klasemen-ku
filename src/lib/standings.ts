import { getKnockoutChampion, getMatchWinnerId } from "./bracket";
import type {
  FormResult,
  Match,
  MonthlyHighlights,
  MonthlyPlayerRow,
  Player,
  PlayerMatchHistoryItem,
  PlayerProfileData,
  StandingRow,
  Tournament,
} from "./types";

export function isMatchPlayed(match: Pick<Match, "home_score" | "away_score">): boolean {
  return match.home_score !== null && match.away_score !== null;
}

/**
 * Menghitung klasemen turnamen berdasarkan aturan PRD bagian 4.5:
 * Menang = 3, Seri = 1, Kalah = 0.
 * Tie-breaker: Poin -> Selisih Gol (SG) -> Gol Masuk (GM) -> Kemenangan (M) -> Nama A-Z.
 */
export function calculateStandings(players: Player[], matches: Match[]): StandingRow[] {
  const map = new Map<string, Omit<StandingRow, "rank">>();

  for (const player of players) {
    map.set(player.id, {
      player,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDiff: 0,
      points: 0,
    });
  }

  for (const match of matches) {
    if (!isMatchPlayed(match)) continue;
    if (!match.home_player_id || !match.away_player_id) continue;
    const home = map.get(match.home_player_id);
    const away = map.get(match.away_player_id);
    if (!home || !away) continue;

    const hs = match.home_score!;
    const as = match.away_score!;
    const winnerId = getMatchWinnerId(match);

    home.played += 1;
    away.played += 1;
    home.goalsFor += hs;
    home.goalsAgainst += as;
    away.goalsFor += as;
    away.goalsAgainst += hs;

    if (winnerId === match.home_player_id) {
      home.won += 1;
      home.points += 3;
      away.lost += 1;
    } else if (winnerId === match.away_player_id) {
      away.won += 1;
      away.points += 3;
      home.lost += 1;
    } else {
      home.drawn += 1;
      away.drawn += 1;
      home.points += 1;
      away.points += 1;
    }
  }

  const rows = Array.from(map.values()).map((row) => ({
    ...row,
    goalDiff: row.goalsFor - row.goalsAgainst,
  }));

  rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.goalDiff !== a.goalDiff) return b.goalDiff - a.goalDiff;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    if (b.won !== a.won) return b.won - a.won;
    return a.player.name.localeCompare(b.player.name, "id");
  });

  return rows.map((row, index) => ({
    ...row,
    rank: index + 1,
  }));
}

/**
 * Menghasilkan pasangan jadwal round-robin (semua peserta ketemu semua 1x)
 * menggunakan circle method agar distribusi ronde rapi.
 */
export function generateRoundRobinPairs(
  playerIds: string[],
  startRound = 1
): Array<{ home_player_id: string; away_player_id: string; round: number }> {
  if (playerIds.length < 2) return [];

  const list: Array<string | null> = [...playerIds];
  if (list.length % 2 !== 0) {
    list.push(null); // bye
  }

  const n = list.length;
  const totalRounds = n - 1;
  const half = n / 2;
  const pairs: Array<{ home_player_id: string; away_player_id: string; round: number }> = [];

  for (let r = 0; r < totalRounds; r++) {
    const roundNumber = startRound + r;
    for (let i = 0; i < half; i++) {
      const p1 = list[i];
      const p2 = list[n - 1 - i];
      if (!p1 || !p2) continue;
      // Tukar posisi home/away selang-seling agar seimbang
      if ((r + i) % 2 === 0) {
        pairs.push({ home_player_id: p1, away_player_id: p2, round: roundNumber });
      } else {
        pairs.push({ home_player_id: p2, away_player_id: p1, round: roundNumber });
      }
    }

    // Rotasi semua elemen kecuali indeks 0
    const last = list.pop()!;
    list.splice(1, 0, last);
  }

  return pairs;
}

export function calculateMonthlyStandings(params: {
  tournaments: Tournament[];
  playersByTournament: Map<string, Player[]>;
  matchesByTournament: Map<string, Match[]>;
}): { standings: MonthlyPlayerRow[]; highlights: MonthlyHighlights; totalMatchesPlayed: number } {
  const { tournaments, playersByTournament, matchesByTournament } = params;
  const agg = new Map<string, Omit<MonthlyPlayerRow, "rank" | "winRate">>();
  let totalMatchesPlayed = 0;

  for (const tournament of tournaments) {
    const tPlayers = playersByTournament.get(tournament.id) ?? [];
    const tMatches = matchesByTournament.get(tournament.id) ?? [];
    const playedMatches = tMatches.filter(isMatchPlayed);
    totalMatchesPlayed += playedMatches.length;

    const tStandings = calculateStandings(tPlayers, tMatches);
    let championId: string | null = null;
    if (tournament.format === "knockout") {
      const champ = getKnockoutChampion(tMatches, tPlayers);
      championId = champ?.id ?? null;
    } else if (tournament.status === "completed" && playedMatches.length > 0 && tStandings.length > 0) {
      championId = tStandings[0].player.id;
    }

    for (const row of tStandings) {
      const existing = agg.get(row.player.id) ?? {
        player: row.player,
        tournamentsPlayed: 0,
        championships: 0,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDiff: 0,
        points: 0,
      };

      existing.tournamentsPlayed += 1;
      if (championId === row.player.id) {
        existing.championships += 1;
      }
      existing.played += row.played;
      existing.won += row.won;
      existing.drawn += row.drawn;
      existing.lost += row.lost;
      existing.goalsFor += row.goalsFor;
      existing.goalsAgainst += row.goalsAgainst;
      existing.goalDiff = existing.goalsFor - existing.goalsAgainst;
      existing.points += row.points;

      agg.set(row.player.id, existing);
    }
  }

  const rows = Array.from(agg.values()).map((row) => ({
    ...row,
    winRate: row.played > 0 ? Math.round((row.won / row.played) * 100) : 0,
  }));

  rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.goalDiff !== a.goalDiff) return b.goalDiff - a.goalDiff;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    if (b.championships !== a.championships) return b.championships - a.championships;
    return a.player.name.localeCompare(b.player.name, "id");
  });

  const standings: MonthlyPlayerRow[] = rows.map((row, idx) => ({
    ...row,
    rank: idx + 1,
  }));

  const playedRows = standings.filter((r) => r.played > 0);
  const bestPlayer = playedRows[0]
    ? {
        playerName: playedRows[0].player.name,
        valueLabel: `${playedRows[0].points} PTS`,
        subLabel: `${playedRows[0].won}M · ${playedRows[0].winRate}% WR`,
      }
    : null;

  const titlesSorted = [...standings]
    .filter((r) => r.championships > 0)
    .sort((a, b) => b.championships - a.championships || b.points - a.points);
  const mostTitles = titlesSorted[0]
    ? {
        playerName: titlesSorted[0].player.name,
        valueLabel: `${titlesSorted[0].championships}x Juara`,
        subLabel: `dari ${titlesSorted[0].tournamentsPlayed} turnamen`,
      }
    : null;

  const scorersSorted = [...playedRows].sort(
    (a, b) => b.goalsFor - a.goalsFor || a.played - b.played || b.points - a.points
  );
  const topScorer =
    scorersSorted[0] && scorersSorted[0].goalsFor > 0
      ? {
          playerName: scorersSorted[0].player.name,
          valueLabel: `${scorersSorted[0].goalsFor} Gol`,
          subLabel: `${scorersSorted[0].played} main`,
        }
      : null;

  const concededSorted = [...playedRows].sort(
    (a, b) => b.goalsAgainst - a.goalsAgainst || a.goalDiff - b.goalDiff
  );
  const mostConceded =
    concededSorted[0] && concededSorted[0].goalsAgainst > 0
      ? {
          playerName: concededSorted[0].player.name,
          valueLabel: `${concededSorted[0].goalsAgainst} Kebobolan`,
          subLabel: `${concededSorted[0].played} main`,
        }
      : null;

  return {
    standings,
    highlights: {
      bestPlayer,
      mostTitles,
      topScorer,
      mostConceded,
    },
    totalMatchesPlayed,
  };
}

export function calculatePlayerProfile(params: {
  player: Player;
  tournaments: Tournament[];
  playersByTournament: Map<string, Player[]>;
  matchesByTournament: Map<string, Match[]>;
  allPlayersMap: Map<string, Player>;
}): PlayerProfileData {
  const { player, tournaments, playersByTournament, matchesByTournament, allPlayersMap } = params;

  let tournamentsPlayed = 0;
  let championships = 0;
  let played = 0;
  let won = 0;
  let drawn = 0;
  let lost = 0;
  let goalsFor = 0;
  let goalsAgainst = 0;

  const history: PlayerMatchHistoryItem[] = [];

  for (const tournament of tournaments) {
    const tPlayers = playersByTournament.get(tournament.id) ?? [];
    if (!tPlayers.some((p) => p.id === player.id)) continue;

    tournamentsPlayed += 1;
    const tMatches = matchesByTournament.get(tournament.id) ?? [];
    const playedMatches = tMatches.filter(isMatchPlayed);

    if (tournament.format === "knockout") {
      const champ = getKnockoutChampion(tMatches, tPlayers);
      if (champ?.id === player.id) {
        championships += 1;
      }
    } else if (tournament.status === "completed" && playedMatches.length > 0) {
      const tStandings = calculateStandings(tPlayers, tMatches);
      if (tStandings[0]?.player.id === player.id) {
        championships += 1;
      }
    }

    for (const m of playedMatches) {
      if (!m.home_player_id || !m.away_player_id) continue;
      const isHome = m.home_player_id === player.id;
      const isAway = m.away_player_id === player.id;
      if (!isHome && !isAway) continue;

      const playerScore = isHome ? m.home_score! : m.away_score!;
      const opponentScore = isHome ? m.away_score! : m.home_score!;
      const opponentId = isHome ? m.away_player_id : m.home_player_id;
      const opponent = allPlayersMap.get(opponentId);
      const winnerId = getMatchWinnerId(m);

      let result: FormResult = "D";
      if (winnerId === player.id) {
        result = "W";
        won += 1;
      } else if (winnerId && winnerId !== player.id) {
        result = "L";
        lost += 1;
      } else {
        drawn += 1;
      }

      played += 1;
      goalsFor += playerScore;
      goalsAgainst += opponentScore;

      history.push({
        matchId: m.id,
        tournamentId: tournament.id,
        tournamentTitle: tournament.title,
        tournamentDate: tournament.date,
        opponentName: opponent?.name ?? "Pemain",
        playerScore,
        opponentScore,
        result,
        playedAt: m.played_at ?? m.created_at,
      });
    }
  }

  // Urutkan kronologis (lama -> baru) untuk hitung streak & form 5 match terakhir
  history.sort((a, b) => new Date(a.playedAt).getTime() - new Date(b.playedAt).getTime());

  let bestWinStreak = 0;
  let runningWinStreak = 0;
  for (const item of history) {
    if (item.result === "W") {
      runningWinStreak += 1;
      if (runningWinStreak > bestWinStreak) {
        bestWinStreak = runningWinStreak;
      }
    } else {
      runningWinStreak = 0;
    }
  }

  const currentWinStreak = runningWinStreak;
  const recentForm = history.slice(-5).map((item) => item.result);
  const recentMatches = [...history].reverse().slice(0, 20);

  return {
    player,
    tournamentsPlayed,
    championships,
    played,
    won,
    drawn,
    lost,
    winRate: played > 0 ? Math.round((won / played) * 100) : 0,
    goalsFor,
    goalsAgainst,
    goalDiff: goalsFor - goalsAgainst,
    avgGoalsFor: played > 0 ? (goalsFor / played).toFixed(1) : "0.0",
    avgGoalsAgainst: played > 0 ? (goalsAgainst / played).toFixed(1) : "0.0",
    recentForm,
    currentWinStreak,
    bestWinStreak,
    recentMatches,
  };
}
