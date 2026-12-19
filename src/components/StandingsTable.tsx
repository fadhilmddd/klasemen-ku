"use client";

import { useState } from "react";
import Link from "next/link";
import { Trophy } from "lucide-react";
import { formatGoalDiff, getPlayerDisplayName } from "@/lib/format";
import type { StandingRow } from "@/lib/types";

interface StandingsTableProps {
  rows: StandingRow[];
  title?: string;
  isCompleted?: boolean;
  hasPlayedMatches?: boolean;
}

export function StandingsTable({
  rows,
  title = "Klasemen Grup",
  isCompleted = false,
  hasPlayedMatches = true,
}: StandingsTableProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <section className="hud-card overflow-hidden p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-4 w-1 rounded-full bg-primary" />
          <h2 className="font-display text-lg font-bold uppercase tracking-wider text-text">
            {title}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="rounded-lg border border-border bg-surface-2 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-text-muted transition-colors hover:border-primary/40 hover:text-text"
        >
          {expanded ? "Ringkas" : "Detail"}
        </button>
      </div>

      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-text-muted">Belum ada peserta terdaftar.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="bg-surface-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                <th className="rounded-l-lg py-2 pl-2.5 pr-1 text-center">#</th>
                <th className="py-2 px-2">Pemain</th>
                <th className="py-2 px-1.5 text-center" title="Main">
                  M
                </th>
                {expanded && (
                  <>
                    <th className="py-2 px-1 text-center" title="Menang">
                      W
                    </th>
                    <th className="py-2 px-1 text-center" title="Seri">
                      D
                    </th>
                    <th className="py-2 px-1 text-center" title="Kalah">
                      L
                    </th>
                    <th className="py-2 px-1 text-center" title="Gol Masuk">
                      GM
                    </th>
                    <th className="py-2 px-1 text-center" title="Gol Kebobolan">
                      GK
                    </th>
                  </>
                )}
                <th className="py-2 px-1.5 text-center" title="Selisih Gol">
                  SG
                </th>
                <th className="rounded-r-lg py-2 pl-1.5 pr-2.5 text-right" title="Poin">
                  PTS
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border tabular-nums">
              {rows.map((row) => {
                const isFirst = row.rank === 1 && hasPlayedMatches;
                const gdColor =
                  row.goalDiff > 0
                    ? "text-success"
                    : row.goalDiff < 0
                      ? "text-danger"
                      : "text-text-muted";

                return (
                  <tr
                    key={row.player.id}
                    className={
                      isFirst
                        ? "bg-primary/10"
                        : "transition-colors hover:bg-surface-2/50"
                    }
                  >
                    <td
                      className={`py-3 pl-2.5 pr-1 text-center font-semibold ${
                        isFirst
                          ? "border-l-[3px] border-primary text-primary"
                          : "text-text-muted"
                      }`}
                    >
                      {row.rank}
                    </td>
                    <td className="max-w-[140px] truncate py-3 px-2 font-semibold text-text">
                      <Link
                        href={`/players/${row.player.id}`}
                        className="inline-flex max-w-full items-center gap-1.5 transition-colors hover:text-primary"
                      >
                        {isFirst && (
                          <Trophy
                            className={`size-4 shrink-0 ${
                              isCompleted ? "text-warning" : "text-warning/85"
                            }`}
                          />
                        )}
                        <span className="truncate">{getPlayerDisplayName(row.player)}</span>
                      </Link>
                    </td>
                    <td className="py-3 px-1.5 text-center text-text-muted">{row.played}</td>
                    {expanded && (
                      <>
                        <td className="py-3 px-1 text-center text-text-muted">{row.won}</td>
                        <td className="py-3 px-1 text-center text-text-muted">{row.drawn}</td>
                        <td className="py-3 px-1 text-center text-text-muted">{row.lost}</td>
                        <td className="py-3 px-1 text-center text-text-muted">{row.goalsFor}</td>
                        <td className="py-3 px-1 text-center text-text-muted">
                          {row.goalsAgainst}
                        </td>
                      </>
                    )}
                    <td className={`py-3 px-1.5 text-center font-medium ${gdColor}`}>
                      {formatGoalDiff(row.goalDiff)}
                    </td>
                    <td
                      className={`py-3 pl-1.5 pr-2.5 text-right font-display text-base font-bold ${
                        isFirst ? "text-primary" : "text-text"
                      }`}
                    >
                      {row.points}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
