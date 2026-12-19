import type { Match, Player } from "./types";

export interface GeneratedBracketMatch {
  id: string;
  tournament_id: string;
  home_player_id: string | null;
  away_player_id: string | null;
  stage: "knockout";
  round: number;
  bracket_position: number;
  next_match_id: string | null;
  next_match_slot: "home" | "away" | null;
}

export function getBracketSize(playerCount: number): 2 | 4 | 8 | 16 {
  if (playerCount <= 2) return 2;
  if (playerCount <= 4) return 4;
  if (playerCount <= 8) return 8;
  return 16;
}

export function getTotalBracketRounds(bracketSize: number): number {
  return Math.max(1, Math.round(Math.log2(bracketSize)));
}

export function getKnockoutRoundName(round: number, totalRounds: number): string {
  const remaining = totalRounds - round;
  if (remaining <= 0) return "Final";
  if (remaining === 1) return "Semifinal";
  if (remaining === 2) return "Perempat Final";
  return "16 Besar";
}

export function getMatchWinnerId(
  match: Pick<
    Match,
    "home_player_id" | "away_player_id" | "home_score" | "away_score" | "home_penalties" | "away_penalties"
  >
): string | null {
  if (!match.home_player_id || !match.away_player_id) return null;
  if (match.home_score === null || match.away_score === null) return null;

  if (match.home_score > match.away_score) return match.home_player_id;
  if (match.away_score > match.home_score) return match.away_player_id;

  if (match.home_penalties !== null && match.away_penalties !== null) {
    if (match.home_penalties > match.away_penalties) return match.home_player_id;
    if (match.away_penalties > match.home_penalties) return match.away_player_id;
  }

  return null;
}

export function getKnockoutChampion(matches: Match[], players: Player[]): Player | null {
  const knockoutMatches = matches.filter((m) => m.stage === "knockout");
  if (knockoutMatches.length === 0) return null;

  const finalMatch = knockoutMatches.reduce((best, curr) => {
    const bestRound = best.round ?? 0;
    const currRound = curr.round ?? 0;
    return currRound >= bestRound ? curr : best;
  }, knockoutMatches[0]);

  const winnerId = getMatchWinnerId(finalMatch);
  if (!winnerId) return null;
  return players.find((p) => p.id === winnerId) ?? null;
}

/**
 * Membangun bagan Knockout (2, 4, 8, atau 16 slot) lengkap dengan relasi next_match_id
 * dan BYE otomatis jika jumlah pemain bukan pangkat 2.
 * Mengembalikan array terurut dari ronde tertinggi (Final) ke Ronde 1 agar aman di-insert
 * secara berurutan terhadap foreign key next_match_id.
 */
export function buildKnockoutBracket(
  tournamentId: string,
  playerIds: string[]
): { bracketSize: 2 | 4 | 8 | 16; matches: GeneratedBracketMatch[] } {
  const bracketSize = getBracketSize(playerIds.length);
  const totalRounds = getTotalBracketRounds(bracketSize);

  // Buat grid match per ronde (1-indexed)
  const rounds = new Map<number, GeneratedBracketMatch[]>();

  for (let round = totalRounds; round >= 1; round--) {
    const matchCount = Math.pow(2, totalRounds - round);
    const list: GeneratedBracketMatch[] = [];
    const nextRoundList = rounds.get(round + 1);

    for (let pos = 1; pos <= matchCount; pos++) {
      const nextMatch = nextRoundList ? nextRoundList[Math.ceil(pos / 2) - 1] : null;
      const nextSlot: "home" | "away" | null = nextMatch
        ? pos % 2 === 1
          ? "home"
          : "away"
        : null;

      list.push({
        id: crypto.randomUUID(),
        tournament_id: tournamentId,
        home_player_id: null,
        away_player_id: null,
        stage: "knockout",
        round,
        bracket_position: pos,
        next_match_id: nextMatch ? nextMatch.id : null,
        next_match_slot: nextSlot,
      });
    }

    rounds.set(round, list);
  }

  // Distribusikan pemain + BYE secara merata di Ronde 1
  const round1 = rounds.get(1)!;
  const byeCount = bracketSize - playerIds.length;
  const realMatchCount = round1.length - byeCount;

  let playerCursor = 0;

  // Match yang dimainkan di Ronde 1
  for (let i = 0; i < realMatchCount; i++) {
    round1[i].home_player_id = playerIds[playerCursor++] ?? null;
    round1[i].away_player_id = playerIds[playerCursor++] ?? null;
  }

  // Slot BYE: pemain langsung naik otomatis ke Ronde 2
  const round2 = rounds.get(2);
  for (let i = realMatchCount; i < round1.length; i++) {
    const byePlayer = playerIds[playerCursor++] ?? null;
    round1[i].home_player_id = byePlayer;
    round1[i].away_player_id = null;

    if (byePlayer && round2 && round1[i].next_match_id && round1[i].next_match_slot) {
      const target = round2.find((m) => m.id === round1[i].next_match_id);
      if (target) {
        if (round1[i].next_match_slot === "home") {
          target.home_player_id = byePlayer;
        } else {
          target.away_player_id = byePlayer;
        }
      }
    }
  }

  // Kumpulkan dari Final ke Ronde 1 (agar foreign key next_match_id selalu valid saat insert)
  const allMatches: GeneratedBracketMatch[] = [];
  for (let round = totalRounds; round >= 1; round--) {
    allMatches.push(...(rounds.get(round) ?? []));
  }

  return { bracketSize, matches: allMatches };
}
