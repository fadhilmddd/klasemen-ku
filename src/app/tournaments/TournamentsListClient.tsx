"use client";

import { useState } from "react";
import Link from "next/link";
import { Calendar, ChevronRight, Plus, Trophy, Users } from "lucide-react";
import { formatDateId } from "@/lib/format";
import type { TournamentSummary } from "@/lib/types";

interface TournamentsListClientProps {
  tournaments: TournamentSummary[];
  isAdmin: boolean;
}

type FilterStatus = "all" | "ongoing" | "completed";

export function TournamentsListClient({ tournaments, isAdmin }: TournamentsListClientProps) {
  const [filter, setFilter] = useState<FilterStatus>("all");

  const filtered = tournaments.filter((t) => (filter === "all" ? true : t.status === filter));

  return (
    <div className={`flex flex-col gap-4 ${isAdmin ? "pb-28" : "pb-10"}`}>
      <div className="flex items-center gap-2">
        {(
          [
            { key: "all", label: `Semua (${tournaments.length})` },
            {
              key: "ongoing",
              label: `Live (${tournaments.filter((t) => t.status === "ongoing").length})`,
            },
            {
              key: "completed",
              label: `Selesai (${tournaments.filter((t) => t.status === "completed").length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              filter === tab.key
                ? "border-primary bg-primary/15 text-primary"
                : "border-border bg-surface text-text-muted hover:text-text"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="hud-card flex flex-col items-center gap-2 p-8 text-center">
          <Trophy className="size-10 text-warning/80" />
          <p className="font-display text-lg font-bold uppercase tracking-wide text-text">
            Belum ada turnamen
          </p>
          <p className="text-xs text-text-muted">
            {isAdmin
              ? "Tekan tombol di bawah untuk membuat turnamen PES baru."
              : "Turnamen akan tampil di sini begitu dibuat oleh Host."}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((t) => {
            const isLive = t.status === "ongoing";
            return (
              <Link
                key={t.id}
                href={`/tournaments/${t.id}`}
                className="group flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary/50"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {isLive ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-success/40 bg-success/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-success">
                          <span className="size-1.5 rounded-full bg-success" />
                          LIVE
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full border border-border bg-surface-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-text-muted">
                          SELESAI
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-xs text-text-muted">
                        <Calendar className="size-3.5" />
                        {formatDateId(t.date)}
                      </span>
                    </div>
                    <h2 className="mt-1.5 truncate font-display text-xl font-bold uppercase tracking-wide text-text group-hover:text-primary">
                      {t.title}
                    </h2>
                  </div>
                  <ChevronRight className="mt-1 size-5 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-xs text-text-muted tabular-nums">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-3.5" />
                      {t.playerCount} pemain
                    </span>
                    <span>
                      {t.playedMatchCount}/{t.totalMatchCount} match
                    </span>
                  </div>

                  {t.championName ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-warning">
                      <Trophy className="size-3.5" />
                      {t.championName}
                    </span>
                  ) : t.leaderName ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-primary">
                      #1 {t.leaderName}
                    </span>
                  ) : (
                    <span>Belum ada skor</span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {isAdmin && (
        <div className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-[480px] bg-gradient-to-t from-bg via-bg/95 to-transparent px-4 pb-5 pt-4">
          <Link
            href="/tournaments/new"
            className="btn-hud flex h-14 w-full items-center justify-center gap-2 bg-primary font-display text-lg font-bold uppercase tracking-wider text-primary-fg shadow-glow"
          >
            <Plus className="size-5" />
            Buat Turnamen
          </Link>
        </div>
      )}
    </div>
  );
}
