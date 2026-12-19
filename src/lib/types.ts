export type TournamentStatus = "ongoing" | "completed";
export type TournamentFormat = "group" | "knockout";
export type MatchStage = "group" | "knockout";

export interface Player {
  id: string;
  name: string;
  nickname: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Tournament {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  status: TournamentStatus;
  format: TournamentFormat;
  knockout_size: number | null;
  created_by: string | null;
  created_at: string;
}

export interface Match {
  id: string;
  tournament_id: string;
  home_player_id: string | null;
  away_player_id: string | null;
  home_score: number | null;
  away_score: number | null;
  home_penalties: number | null;
  away_penalties: number | null;
  stage: MatchStage;
  round: number | null;
  bracket_position: number | null;
  next_match_id: string | null;
  next_match_slot: "home" | "away" | null;
  played_at: string | null;
  created_at: string;
}

export interface StandingRow {
  rank: number;
  player: Player;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
}

export interface TournamentSummary extends Tournament {
  playerCount: number;
  playedMatchCount: number;
  totalMatchCount: number;
  leaderName: string | null;
  championName: string | null;
}

export interface TournamentDetail {
  tournament: Tournament;
  players: Player[];
  matches: Match[];
  standings: StandingRow[];
}

export interface MonthlyPlayerRow {
  rank: number;
  player: Player;
  tournamentsPlayed: number;
  championships: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
  winRate: number; // 0 - 100
}

export interface MonthlyHighlight {
  playerName: string;
  valueLabel: string;
  subLabel?: string;
}

export interface MonthlyHighlights {
  bestPlayer: MonthlyHighlight | null;
  mostTitles: MonthlyHighlight | null;
  topScorer: MonthlyHighlight | null;
  mostConceded: MonthlyHighlight | null;
}

export interface MonthlyRecapData {
  month: string; // YYYY-MM
  availableMonths: string[];
  tournaments: TournamentSummary[];
  standings: MonthlyPlayerRow[];
  highlights: MonthlyHighlights;
  totalMatchesPlayed: number;
}

export type FormResult = "W" | "D" | "L";

export interface PlayerMatchHistoryItem {
  matchId: string;
  tournamentId: string;
  tournamentTitle: string;
  tournamentDate: string;
  opponentName: string;
  playerScore: number;
  opponentScore: number;
  result: FormResult;
  playedAt: string;
}

export interface PlayerProfileData {
  player: Player;
  tournamentsPlayed: number;
  championships: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  winRate: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  avgGoalsFor: string;
  avgGoalsAgainst: string;
  recentForm: FormResult[]; // kronologis (paling kanan = terbaru), max 5
  currentWinStreak: number;
  bestWinStreak: number;
  recentMatches: PlayerMatchHistoryItem[]; // terbaru di atas, max 20
}
