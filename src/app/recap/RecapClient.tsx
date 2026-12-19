"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  Calendar,
  ChevronRight,
  Flame,
  ShieldAlert,
  Trophy,
} from "lucide-react";
import { ExportImageButton } from "@/components/ExportImageButton";
import { exportMonthlyRecapPng } from "@/lib/export-image";
import {
  formatDateId,
  formatGoalDiff,
  formatMonthId,
  getPlayerDisplayName,
} from "@/lib/format";
import type { MonthlyRecapData } from "@/lib/types";

interface RecapClientProps {
  data: MonthlyRecapData;
}

type SortKey = "points" | "winRate" | "championships";

export function RecapClient({ data }: RecapClientProps) {
  const router = useRouter();
  const [sortBy, setSortBy] = useState<SortKey>("points");
  const [expanded, setExpanded] = useState(false);

  const sortedStandings = useMemo(() => {
    const copy = [...data.standings];
    copy.sort((a, b) => {
      if (sortBy === "winRate") {
        if (b.winRate !== a.winRate) return b.winRate - a.winRate;
        if (b.won !== a.won) return b.won - a.won;
        return b.points - a.points;
      }
      if (sortBy === "championships") {
        if (b.championships !== a.championships) return b.championships - a.championships;
        return b.points - a.points;
      }
      if (b.points !== a.points) return b.points - a.points;
      if (b.goalDiff !== a.goalDiff) return b.goalDiff - a.goalDiff;
      return b.goalsFor - a.goalsFor;
    });
    return copy.map((row, idx) => ({ ...row, rank: idx + 1 }));
  }, [data.standings, sortBy]);

  return (
    <div className="flex flex-col gap-5 pb-12">
      {/* Selector Bulan + Share */}
      <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface p-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-muted">
          <Calendar className="size-4 text-primary" />
          <span>Periode</span>
        </div>
        <div className="flex items-center gap-2">
          <select
            aria-label="Pilih bulan rekap"
            value={data.month}
            onChange={(e) => router.push(`/recap?month=${e.target.value}`)}
            className="h-10 rounded-xl border border-border bg-surface-2 px-3 font-display text-base font-bold uppercase tracking-wider text-text focus:border-primary focus:outline-none"
          >
            {data.availableMonths.map((m) => (
              <option key={m} value={m}>
                {formatMonthId(m)}
              </option>
            ))}
          </select>
          <ExportImageButton label="PNG" onExport={() => exportMonthlyRecapPng(data)} />
        </div>
      </div>

      {data.tournaments.length === 0 ? (
        <div className="hud-card flex flex-col items-center gap-2 p-8 text-center">
          <Trophy className="size-10 text-text-muted/60" />
          <p className="font-display text-xl font-bold uppercase tracking-wide text-text">
            Belum ada turnamen
          </p>
          <p className="text-xs text-text-muted">
            Tidak ada data turnamen pada bulan {formatMonthId(data.month)}.
          </p>
        </div>
      ) : (
        <>
          {/* Ringkasan Mini */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-border bg-surface px-3.5 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                Total Turnamen
              </p>
              <p className="mt-0.5 font-display text-2xl font-bold text-text tabular-nums">
                {data.tournaments.length}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface px-3.5 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                Total Match Selesai
              </p>
              <p className="mt-0.5 font-display text-2xl font-bold text-primary tabular-nums">
                {data.totalMatchesPlayed}
              </p>
            </div>
          </div>

          {/* 4 Kartu Highlight Bulanan */}
          <section className="grid grid-cols-2 gap-2.5">
            <HighlightCard
              icon={<Award className="size-4 text-primary" />}
              title="Pemain Terbaik"
              accent="border-primary/30 bg-primary/5"
              valueColor="text-primary"
              highlight={data.highlights.bestPlayer}
            />
            <HighlightCard
              icon={<Trophy className="size-4 text-warning" />}
              title="Juara Terbanyak"
              accent="border-warning/30 bg-warning/5"
              valueColor="text-warning"
              highlight={data.highlights.mostTitles}
            />
            <HighlightCard
              icon={<Flame className="size-4 text-success" />}
              title="Top Skor"
              accent="border-success/30 bg-success/5"
              valueColor="text-success"
              highlight={data.highlights.topScorer}
            />
            <HighlightCard
              icon={<ShieldAlert className="size-4 text-danger" />}
              title="Lumbung Gol"
              accent="border-danger/30 bg-danger/5"
              valueColor="text-danger"
              highlight={data.highlights.mostConceded}
            />
          </section>

          {/* Tabel Akumulasi Bulanan */}
          <section className="hud-card overflow-hidden p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="h-4 w-1 rounded-full bg-primary" />
                <h2 className="font-display text-lg font-bold uppercase tracking-wider text-text">
                  Klasemen {formatMonthId(data.month)}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="rounded-lg border border-border bg-surface-2 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-text-muted hover:border-primary/40 hover:text-text"
              >
                {expanded ? "Ringkas" : "Detail"}
              </button>
            </div>

            <div className="mb-3 flex items-center gap-1.5">
              {(
                [
                  { key: "points", label: "Poin" },
                  { key: "winRate", label: "Win Rate" },
                  { key: "championships", label: "Juara" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setSortBy(opt.key)}
                  className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                    sortBy === opt.key
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border bg-surface-2 text-text-muted hover:text-text"
                  }`}
                >
                  Urut: {opt.label}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="bg-surface-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                    <th className="rounded-l-lg py-2 pl-2 pr-1 text-center">#</th>
                    <th className="py-2 px-1.5">Pemain</th>
                    <th className="py-2 px-1 text-center" title="Juara">
                      🏆
                    </th>
                    <th className="py-2 px-1 text-center" title="Main">
                      M
                    </th>
                    {expanded && (
                      <>
                        <th className="py-2 px-1 text-center" title="Turnamen Diikuti">
                          Tur
                        </th>
                        <th className="py-2 px-1 text-center" title="Menang-Seri-Kalah">
                          W-D-L
                        </th>
                        <th className="py-2 px-1 text-center" title="Gol Masuk:Kebobolan">
                          GM:GK
                        </th>
                      </>
                    )}
                    <th className="py-2 px-1 text-center" title="Selisih Gol">
                      SG
                    </th>
                    <th className="py-2 px-1 text-center" title="Win Rate">
                      WR
                    </th>
                    <th className="rounded-r-lg py-2 pl-1 pr-2 text-right" title="Poin">
                      PTS
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border tabular-nums">
                  {sortedStandings.map((row) => {
                    const isFirst = row.rank === 1 && row.played > 0;
                    const gdColor =
                      row.goalDiff > 0
                        ? "text-success"
                        : row.goalDiff < 0
                          ? "text-danger"
                          : "text-text-muted";

                    return (
                      <tr key={row.player.id} className={isFirst ? "bg-primary/10" : ""}>
                        <td
                          className={`py-3 pl-2 pr-1 text-center font-semibold ${
                            isFirst
                              ? "border-l-[3px] border-primary text-primary"
                              : "text-text-muted"
                          }`}
                        >
                          {row.rank}
                        </td>
                        <td className="max-w-[120px] truncate py-3 px-1.5 font-semibold text-text">
                          <Link
                            href={`/players/${row.player.id}`}
                            className="transition-colors hover:text-primary"
                          >
                            {getPlayerDisplayName(row.player)}
                          </Link>
                        </td>
                        <td className="py-3 px-1 text-center text-xs font-bold text-warning">
                          {row.championships > 0 ? row.championships : "-"}
                        </td>
                        <td className="py-3 px-1 text-center text-text-muted">{row.played}</td>
                        {expanded && (
                          <>
                            <td className="py-3 px-1 text-center text-xs text-text-muted">
                              {row.tournamentsPlayed}
                            </td>
                            <td className="whitespace-nowrap py-3 px-1 text-center text-xs text-text-muted">
                              {row.won}-{row.drawn}-{row.lost}
                            </td>
                            <td className="whitespace-nowrap py-3 px-1 text-center text-xs text-text-muted">
                              {row.goalsFor}:{row.goalsAgainst}
                            </td>
                          </>
                        )}
                        <td className={`py-3 px-1 text-center text-xs font-medium ${gdColor}`}>
                          {formatGoalDiff(row.goalDiff)}
                        </td>
                        <td className="py-3 px-1 text-center text-xs text-text-muted">
                          {row.winRate}%
                        </td>
                        <td
                          className={`py-3 pl-1 pr-2 text-right font-display text-base font-bold ${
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
          </section>

          {/* Riwayat Turnamen Bulan Ini */}
          <section className="flex flex-col gap-2.5">
            <h2 className="font-display text-base font-bold uppercase tracking-wider text-text">
              Riwayat Turnamen ({data.tournaments.length})
            </h2>

            <div className="flex flex-col gap-2">
              {data.tournaments.map((t) => (
                <Link
                  key={t.id}
                  href={`/tournaments/${t.id}`}
                  className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-3.5 py-3 transition-colors hover:border-primary/50"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          t.status === "ongoing"
                            ? "bg-success/15 text-success"
                            : "bg-surface-2 text-text-muted"
                        }`}
                      >
                        {t.status === "ongoing" ? "LIVE" : "SELESAI"}
                      </span>
                      <span className="text-xs text-text-muted">{formatDateId(t.date)}</span>
                    </div>
                    <p className="mt-1 truncate font-display text-lg font-bold uppercase text-text group-hover:text-primary">
                      {t.title}
                    </p>
                    <p className="text-xs text-text-muted">
                      {t.championName
                        ? `🏆 Juara: ${t.championName}`
                        : t.leaderName
                          ? `#1 Sementara: ${t.leaderName}`
                          : `${t.playedMatchCount} match dimainkan`}
                    </p>
                  </div>
                  <ChevronRight className="size-5 shrink-0 text-text-muted group-hover:text-primary" />
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function HighlightCard({
  icon,
  title,
  accent,
  valueColor,
  highlight,
}: {
  icon: React.ReactNode;
  title: string;
  accent: string;
  valueColor: string;
  highlight: { playerName: string; valueLabel: string; subLabel?: string } | null;
}) {
  return (
    <div className={`flex flex-col justify-between rounded-xl border p-3.5 ${accent}`}>
      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-text-muted">
        {icon}
        <span className="truncate">{title}</span>
      </div>
      {highlight ? (
        <div className="mt-2">
          <p className="truncate font-display text-lg font-bold uppercase leading-tight text-text">
            {highlight.playerName}
          </p>
          <p className={`mt-0.5 font-display text-base font-bold tabular-nums ${valueColor}`}>
            {highlight.valueLabel}
          </p>
          {highlight.subLabel && (
            <p className="text-[11px] text-text-muted">{highlight.subLabel}</p>
          )}
        </div>
      ) : (
        <p className="mt-3 text-xs text-text-muted">Belum ada data</p>
      )}
    </div>
  );
}
