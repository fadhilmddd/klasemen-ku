import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronRight, Flame, Trophy } from "lucide-react";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { formatDateId, formatGoalDiff } from "@/lib/format";
import { getPlayerProfile } from "@/lib/queries";
import type { FormResult } from "@/lib/types";

export const metadata = {
  title: "Profil Pemain",
};

interface PlayerProfilePageProps {
  params: Promise<{ id: string }>;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function FormBadge({ result }: { result: FormResult }) {
  const styles =
    result === "W"
      ? "border-success/50 bg-success/15 text-success"
      : result === "L"
        ? "border-danger/50 bg-danger/15 text-danger"
        : "border-border bg-surface-2 text-text-muted";

  return (
    <span
      className={`grid size-9 place-items-center rounded-lg border font-display text-base font-bold ${styles}`}
    >
      {result}
    </span>
  );
}

async function PlayerProfileContent({ params }: PlayerProfilePageProps) {
  const { id } = await params;
  if (!UUID_REGEX.test(id)) {
    notFound();
  }

  const profile = await getPlayerProfile(id);
  if (!profile) {
    notFound();
  }

  const { player } = profile;
  const initials = (player.nickname || player.name).slice(0, 2).toUpperCase();

  return (
    <main className="flex flex-1 flex-col gap-5 pb-12 pt-5">
      <div className="flex items-center justify-between">
        <Link
          href="/players"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-4" />
          Daftar Pemain
        </Link>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
            player.is_active
              ? "border-success/40 bg-success/10 text-success"
              : "border-border bg-surface-2 text-text-muted"
          }`}
        >
          {player.is_active ? "Aktif" : "Diarsipkan"}
        </span>
      </div>

      {/* Header Profil */}
      <section className="hud-card flex items-center gap-4 p-4">
        <div className="grid size-16 shrink-0 place-items-center rounded-2xl border border-primary/40 bg-primary/10 font-display text-2xl font-bold text-primary shadow-glow">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-2xl font-bold uppercase tracking-wide text-text">
            {player.name}
          </h1>
          {player.nickname && (
            <p className="text-xs text-text-muted">Panggilan: {player.nickname}</p>
          )}
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-text-muted tabular-nums">
            <span>{profile.tournamentsPlayed} turnamen</span>
            <span>&bull;</span>
            <span className="inline-flex items-center gap-1 font-semibold text-warning">
              <Trophy className="size-3.5" />
              {profile.championships}x Juara
            </span>
          </div>
        </div>
      </section>

      {/* Form 5 Match Terakhir & Win Streak */}
      <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold uppercase tracking-wider text-text">
            Form 5 Match Terakhir
          </h2>
          <span className="text-[11px] text-text-muted">Kiri → Kanan (Terbaru)</span>
        </div>

        {profile.recentForm.length === 0 ? (
          <p className="text-xs text-text-muted">Belum ada pertandingan yang dimainkan.</p>
        ) : (
          <div className="flex items-center gap-2">
            {profile.recentForm.map((res, idx) => (
              <FormBadge key={`${idx}-${res}`} result={res} />
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-3">
          <div className="rounded-xl border border-border bg-surface-2 px-3 py-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
              Win Streak Aktif
            </p>
            <p className="mt-0.5 inline-flex items-center gap-1.5 font-display text-2xl font-bold text-primary tabular-nums">
              <Flame className="size-5" />
              {profile.currentWinStreak}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface-2 px-3 py-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
              Rekor Win Streak
            </p>
            <p className="mt-0.5 font-display text-2xl font-bold text-warning tabular-nums">
              {profile.bestWinStreak}
            </p>
          </div>
        </div>
      </section>

      {/* Statistik Sepanjang Masa */}
      <section className="grid grid-cols-2 gap-2.5 tabular-nums">
        <StatBox label="Total Main" value={String(profile.played)} sub={`${profile.won}M · ${profile.drawn}S · ${profile.lost}K`} />
        <StatBox label="Win Rate" value={`${profile.winRate}%`} accent="text-primary" sub={`Selisih Gol ${formatGoalDiff(profile.goalDiff)}`} />
        <StatBox label="Gol Masuk" value={String(profile.goalsFor)} accent="text-success" sub={`Rata-rata ${profile.avgGoalsFor} / match`} />
        <StatBox label="Kebobolan" value={String(profile.goalsAgainst)} accent="text-danger" sub={`Rata-rata ${profile.avgGoalsAgainst} / match`} />
      </section>

      {/* Riwayat Pertandingan Terakhir */}
      <section className="flex flex-col gap-2.5">
        <h2 className="font-display text-base font-bold uppercase tracking-wider text-text">
          Riwayat Pertandingan ({profile.recentMatches.length})
        </h2>

        {profile.recentMatches.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface p-6 text-center text-xs text-text-muted">
            Belum ada riwayat pertandingan untuk pemain ini.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {profile.recentMatches.map((item) => (
              <Link
                key={item.matchId}
                href={`/tournaments/${item.tournamentId}`}
                className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-3.5 py-3 transition-colors hover:border-primary/50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <FormBadge result={item.result} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-text group-hover:text-primary">
                      vs {item.opponentName}
                    </p>
                    <p className="truncate text-[11px] text-text-muted">
                      {item.tournamentTitle} &bull; {formatDateId(item.tournamentDate)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-display text-xl font-bold text-text tabular-nums">
                    {item.playerScore} - {item.opponentScore}
                  </span>
                  <ChevronRight className="size-4 text-text-muted group-hover:text-primary" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

function StatBox({
  label,
  value,
  sub,
  accent = "text-text",
}: {
  label: string;
  value: string;
  sub: string;
  accent?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface p-3.5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">{label}</p>
      <p className={`mt-1 font-display text-2xl font-bold ${accent}`}>{value}</p>
      <p className="mt-0.5 text-[11px] text-text-muted">{sub}</p>
    </div>
  );
}

export default function PlayerProfilePage(props: PlayerProfilePageProps) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PlayerProfileContent {...props} />
    </Suspense>
  );
}
