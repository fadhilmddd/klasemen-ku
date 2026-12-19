"use client";

import { useMemo, useState } from "react";
import { GitBranch, List, Trophy } from "lucide-react";
import { getKnockoutRoundName, getMatchWinnerId, getTotalBracketRounds } from "@/lib/bracket";
import { getPlayerDisplayName } from "@/lib/format";
import { isMatchPlayed } from "@/lib/standings";
import type { Match, Player } from "@/lib/types";

interface KnockoutBracketViewProps {
  matches: Match[];
  players: Player[];
  knockoutSize: number;
  isAdmin: boolean;
  onSelectMatch: (match: Match) => void;
}

export function KnockoutBracketView({
  matches,
  players,
  knockoutSize,
  isAdmin,
  onSelectMatch,
}: KnockoutBracketViewProps) {
  const [viewMode, setViewMode] = useState<"rounds" | "tree">("rounds");

  const playerMap = useMemo(() => {
    const map = new Map<string, Player>();
    for (const p of players) map.set(p.id, p);
    return map;
  }, [players]);

  const totalRounds = getTotalBracketRounds(knockoutSize);
  const knockoutMatches = useMemo(
    () => matches.filter((m) => m.stage === "knockout"),
    [matches]
  );

  const rounds = useMemo(() => {
    const grouped: Array<{ round: number; name: string; matches: Match[] }> = [];
    for (let r = 1; r <= totalRounds; r++) {
      const list = knockoutMatches
        .filter((m) => m.round === r)
        .sort((a, b) => (a.bracket_position ?? 0) - (b.bracket_position ?? 0));
      grouped.push({
        round: r,
        name: getKnockoutRoundName(r, totalRounds),
        matches: list,
      });
    }
    return grouped;
  }, [knockoutMatches, totalRounds]);

  // Default ke ronde pertama yang masih punya match siap dimainkan tapi belum selesai
  const defaultRound = useMemo(() => {
    for (const r of rounds) {
      const hasPendingPlayable = r.matches.some(
        (m) => m.home_player_id && m.away_player_id && !isMatchPlayed(m)
      );
      if (hasPendingPlayable) return r.round;
    }
    return totalRounds;
  }, [rounds, totalRounds]);

  const [selectedRound, setSelectedRound] = useState<number>(defaultRound);
  const activeRoundGroup = rounds.find((r) => r.round === selectedRound) ?? rounds[0];

  function renderMatchCard(match: Match, compact = false) {
    const home = match.home_player_id ? playerMap.get(match.home_player_id) : null;
    const away = match.away_player_id ? playerMap.get(match.away_player_id) : null;
    const isBye = Boolean(match.round === 1 && home && !away);
    const isReady = Boolean(home && away);
    const played = isMatchPlayed(match);
    const winnerId = getMatchWinnerId(match);
    const hasPenalties =
      match.home_penalties !== null && match.away_penalties !== null;
    const isFinal = match.round === totalRounds;

    const canTap = isAdmin && isReady;

    return (
      <button
        key={match.id}
        type="button"
        disabled={!canTap}
        onClick={() => canTap && onSelectMatch(match)}
        className={`flex w-full flex-col gap-1.5 rounded-xl border text-left transition-colors ${
          isFinal
            ? "border-warning/40 bg-surface p-3.5"
            : "border-border bg-surface p-3"
        } ${canTap ? "cursor-pointer hover:border-primary/60" : "cursor-default"} ${
          compact ? "min-w-[215px]" : ""
        }`}
      >
        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-text-muted">
          <span className="inline-flex items-center gap-1">
            {isFinal && <Trophy className="size-3 text-warning" />}
            {isFinal ? "FINAL" : `Match #${match.bracket_position ?? 1}`}
          </span>
          {isBye ? (
            <span className="rounded bg-surface-2 px-1.5 py-0.5 text-primary">BYE</span>
          ) : played ? (
            <span className="text-success">SELESAI</span>
          ) : isReady ? (
            <span className="text-primary">{isAdmin ? "TAP ISI SKOR" : "SIAP MAIN"}</span>
          ) : (
            <span>MENUNGGU</span>
          )}
        </div>

        {/* Home row */}
        <div
          className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 ${
            winnerId && winnerId === match.home_player_id
              ? "bg-primary/15 text-primary"
              : "bg-surface-2/60 text-text"
          }`}
        >
          <span
            className={`truncate text-sm font-semibold ${
              !home ? "italic text-text-muted/60" : ""
            }`}
          >
            {home ? getPlayerDisplayName(home) : "Menunggu pemenang"}
          </span>
          <span className="font-display text-lg font-bold tabular-nums">
            {played ? match.home_score : isBye ? "✓" : "-"}
          </span>
        </div>

        {/* Away row */}
        <div
          className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 ${
            winnerId && winnerId === match.away_player_id
              ? "bg-primary/15 text-primary"
              : "bg-surface-2/60 text-text"
          }`}
        >
          <span
            className={`truncate text-sm font-semibold ${
              !away ? "italic text-text-muted/60" : ""
            }`}
          >
            {away ? getPlayerDisplayName(away) : isBye ? "BYE (Lolos otomatis)" : "Menunggu pemenang"}
          </span>
          <span className="font-display text-lg font-bold tabular-nums">
            {played ? match.away_score : "-"}
          </span>
        </div>

        {hasPenalties && (
          <p className="text-center text-[11px] font-bold uppercase tracking-wider text-warning tabular-nums">
            Adu Penalti: {match.home_penalties} - {match.away_penalties}
          </p>
        )}
      </button>
    );
  }

  return (
    <section className="flex flex-col gap-4">
      {/* Toggle Mode Tampilan: Per Ronde vs Bagan Tree */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-4 w-1 rounded-full bg-primary" />
          <h2 className="font-display text-lg font-bold uppercase tracking-wider text-text">
            Bagan Knockout
          </h2>
        </div>

        <div className="inline-flex rounded-xl border border-border bg-surface-2 p-0.5 text-[11px] font-bold uppercase">
          <button
            type="button"
            onClick={() => setViewMode("rounds")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition-colors ${
              viewMode === "rounds"
                ? "bg-primary text-primary-fg"
                : "text-text-muted hover:text-text"
            }`}
          >
            <List className="size-3.5" />
            Ronde
          </button>
          <button
            type="button"
            onClick={() => setViewMode("tree")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition-colors ${
              viewMode === "tree"
                ? "bg-primary text-primary-fg"
                : "text-text-muted hover:text-text"
            }`}
          >
            <GitBranch className="size-3.5" />
            Bagan
          </button>
        </div>
      </div>

      {viewMode === "rounds" ? (
        <div className="flex flex-col gap-3">
          {/* Pill Tabs Per Ronde */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {rounds.map((r) => {
              const active = r.round === activeRoundGroup?.round;
              return (
                <button
                  key={r.round}
                  type="button"
                  onClick={() => setSelectedRound(r.round)}
                  className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors ${
                    active
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border bg-surface text-text-muted hover:text-text"
                  }`}
                >
                  {r.name}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2.5">
            {activeRoundGroup?.matches.map((m) => renderMatchCard(m, false))}
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto pb-2">
          <div className="flex min-w-max items-stretch gap-4">
            {rounds.map((r) => (
              <div key={r.round} className="flex w-[225px] flex-col gap-3">
                <div className="rounded-lg border border-border bg-surface-2 py-1.5 text-center font-display text-xs font-bold uppercase tracking-wider text-primary">
                  {r.name}
                </div>
                <div className="flex flex-1 flex-col justify-around gap-3">
                  {r.matches.map((m) => renderMatchCard(m, true))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
