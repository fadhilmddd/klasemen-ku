import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, Plus, Trophy, Users } from "lucide-react";
import { ContentSkeleton } from "@/components/LoadingSkeleton";
import { StandingsTable } from "@/components/StandingsTable";
import { getCurrentUser } from "@/lib/auth";
import { formatDateId, formatMonthId } from "@/lib/format";
import { getDashboardData } from "@/lib/queries";
import { isMatchPlayed } from "@/lib/standings";

async function HomeContent() {
  const [user, { totalTournaments, featuredDetail, monthlyRecap }] = await Promise.all([
    getCurrentUser(),
    getDashboardData(),
  ]);

  const isAdmin = Boolean(user);
  const playedCount = featuredDetail
    ? featuredDetail.matches.filter(isMatchPlayed).length
    : 0;

  return (
    <main className={`flex flex-1 flex-col gap-5 ${isAdmin ? "pb-28" : "pb-10"}`}>
      {featuredDetail ? (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                {featuredDetail.tournament.status === "ongoing" ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-success/40 bg-success/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-success">
                    <span className="size-1.5 rounded-full bg-success" />
                    LIVE
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-full border border-border bg-surface-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-text-muted">
                    TERBARU
                  </span>
                )}
                <span className="text-xs text-text-muted">
                  {formatDateId(featuredDetail.tournament.date)}
                </span>
              </div>
              <h2 className="mt-1 truncate font-display text-2xl font-bold uppercase tracking-wide text-text">
                {featuredDetail.tournament.title}
              </h2>
            </div>

            <Link
              href={`/tournaments/${featuredDetail.tournament.id}`}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-primary/40 bg-primary/10 px-3 py-2 text-xs font-bold uppercase tracking-wider text-primary transition-colors hover:bg-primary/20"
            >
              Buka
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          {featuredDetail.tournament.format === "knockout" ? (
            <div className="hud-card flex items-center justify-between gap-3 p-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  Format Knockout · Sistem Gugur
                </p>
                <p className="mt-1 text-sm text-text-muted">
                  {featuredDetail.players.length} pemain &bull; {playedCount} match selesai
                </p>
              </div>
              <Link
                href={`/tournaments/${featuredDetail.tournament.id}`}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-3.5 font-display text-sm font-bold uppercase tracking-wider text-primary-fg shadow-glow"
              >
                Lihat Bagan
              </Link>
            </div>
          ) : (
            <StandingsTable
              rows={featuredDetail.standings}
              title="Klasemen Grup"
              isCompleted={featuredDetail.tournament.status === "completed"}
              hasPlayedMatches={playedCount > 0}
            />
          )}
        </section>
      ) : (
        <section className="hud-card flex flex-col items-center gap-2.5 p-7 text-center">
          <Trophy className="size-11 text-warning" />
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide">
            Siap Mabar PES?
          </h2>
          <p className="max-w-xs text-xs text-text-muted">
            {isAdmin
              ? "Tambahkan pemain tongkrongan lalu buat turnamen pertamamu sekarang."
              : "Belum ada turnamen yang tercatat. Tunggu Host membuat sesi mabar berikutnya!"}
          </p>
          {isAdmin && (
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <Link
                href="/players"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface-2 px-3.5 text-xs font-bold uppercase tracking-wider text-text hover:border-primary/50"
              >
                <Users className="size-4 text-primary" />
                Kelola Pemain
              </Link>
              <Link
                href="/tournaments/new"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-bold uppercase tracking-wider text-primary-fg"
              >
                <Plus className="size-4" />
                Buat Turnamen
              </Link>
            </div>
          )}
        </section>
      )}

      {/* Kartu Ringkas Rekap Bulan Berjalan */}
      <Link
        href={`/recap?month=${monthlyRecap.month}`}
        className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary/50"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
            <Calendar className="size-3.5" />
            <span>Rekap {formatMonthId(monthlyRecap.month)}</span>
          </div>
          <p className="mt-1 font-display text-lg font-bold uppercase text-text">
            {monthlyRecap.highlights.bestPlayer
              ? `#1 ${monthlyRecap.highlights.bestPlayer.playerName} (${monthlyRecap.highlights.bestPlayer.valueLabel})`
              : `${monthlyRecap.tournaments.length} turnamen bulan ini`}
          </p>
          <p className="text-xs text-text-muted">
            {monthlyRecap.tournaments.length} turnamen &bull; {monthlyRecap.totalMatchesPlayed}{" "}
            match selesai
          </p>
        </div>
        <ArrowRight className="size-5 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
      </Link>

      {/* Akses Cepat */}
      {totalTournaments > 1 && (
        <div className="flex justify-center">
          <Link
            href="/tournaments"
            className="text-xs font-semibold uppercase tracking-wider text-text-muted transition-colors hover:text-primary"
          >
            Lihat semua {totalTournaments} turnamen &rarr;
          </Link>
        </div>
      )}

      {/* Sticky Bottom CTA khusus Admin */}
      {isAdmin && (
        <div className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-[480px] bg-gradient-to-t from-bg via-bg/95 to-transparent px-4 pb-5 pt-4">
          {featuredDetail && featuredDetail.tournament.status === "ongoing" ? (
            <Link
              href={`/tournaments/${featuredDetail.tournament.id}`}
              className="btn-hud flex h-14 w-full items-center justify-center gap-2 bg-primary font-display text-lg font-bold uppercase tracking-wider text-primary-fg shadow-glow"
            >
              <Plus className="size-5" />
              Input Skor ({featuredDetail.tournament.title})
            </Link>
          ) : (
            <Link
              href="/tournaments/new"
              className="btn-hud flex h-14 w-full items-center justify-center gap-2 bg-primary font-display text-lg font-bold uppercase tracking-wider text-primary-fg shadow-glow"
            >
              <Plus className="size-5" />
              Buat Turnamen Baru
            </Link>
          )}
        </div>
      )}
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<ContentSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}
