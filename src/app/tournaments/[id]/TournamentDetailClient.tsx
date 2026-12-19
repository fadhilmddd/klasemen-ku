"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Settings2,
  Sparkles,
  Trash2,
  Trophy,
  UserPlus,
  X,
} from "lucide-react";
import { createPlayerAction } from "@/app/actions/players";
import {
  addParticipantToTournamentAction,
  createMatchAction,
  deleteMatchAction,
  deleteTournamentAction,
  generateScheduleAction,
  toggleTournamentStatusAction,
  updateMatchScoreAction,
  updateTournamentAction,
} from "@/app/actions/tournaments";
import { ExportImageButton } from "@/components/ExportImageButton";
import { KnockoutBracketView } from "@/components/KnockoutBracketView";
import { StandingsTable } from "@/components/StandingsTable";
import { getKnockoutChampion } from "@/lib/bracket";
import { exportKnockoutBracketPng, exportTournamentStandingsPng } from "@/lib/export-image";
import { formatDateId, getPlayerDisplayName } from "@/lib/format";
import { isMatchPlayed } from "@/lib/standings";
import type { Match, Player, StandingRow, Tournament } from "@/lib/types";

interface TournamentDetailClientProps {
  tournament: Tournament;
  players: Player[];
  allActivePlayers: Player[];
  matches: Match[];
  standings: StandingRow[];
  isAdmin: boolean;
}

type DetailTab = "standings" | "matches";

export function TournamentDetailClient({
  tournament,
  players,
  allActivePlayers,
  matches,
  standings,
  isAdmin,
}: TournamentDetailClientProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>("standings");
  const [feedback, setFeedback] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  // Bottom sheet: edit skor match yang sudah ada
  const [editingMatch, setEditingMatch] = useState<Match | null>(null);
  const [editHomeScore, setEditHomeScore] = useState<number>(0);
  const [editAwayScore, setEditAwayScore] = useState<number>(0);
  const [editHomePenalties, setEditHomePenalties] = useState<number>(0);
  const [editAwayPenalties, setEditAwayPenalties] = useState<number>(0);

  // Bottom sheet: tambah match & input skor cepat
  const [showNewMatchSheet, setShowNewMatchSheet] = useState(false);
  const [newHomeId, setNewHomeId] = useState<string>(players[0]?.id ?? "");
  const [newAwayId, setNewAwayId] = useState<string>(players[1]?.id ?? "");
  const [newWithScore, setNewWithScore] = useState(true);
  const [newHomeScore, setNewHomeScore] = useState<number>(0);
  const [newAwayScore, setNewAwayScore] = useState<number>(0);

  // Sheet kelola turnamen (Admin)
  const [showSettingsSheet, setShowSettingsSheet] = useState(false);
  const [editTitle, setEditTitle] = useState(tournament.title);
  const [editDate, setEditDate] = useState(tournament.date);
  const [quickPlayerName, setQuickPlayerName] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const playerMap = useMemo(() => {
    const map = new Map<string, Player>();
    for (const p of players) map.set(p.id, p);
    return map;
  }, [players]);

  const unplayedMatches = useMemo(() => matches.filter((m) => !isMatchPlayed(m)), [matches]);
  const playedMatches = useMemo(() => {
    return matches
      .filter(isMatchPlayed)
      .sort((a, b) => {
        const ta = a.played_at ? new Date(a.played_at).getTime() : 0;
        const tb = b.played_at ? new Date(b.played_at).getTime() : 0;
        return tb - ta;
      });
  }, [matches]);

  const availableToAdd = useMemo(() => {
    const currentIds = new Set(players.map((p) => p.id));
    return allActivePlayers.filter((p) => !currentIds.has(p.id));
  }, [allActivePlayers, players]);

  const isKnockout = tournament.format === "knockout";
  const isOngoing = tournament.status === "ongoing";
  const monthKey = tournament.date.slice(0, 7);

  function showToast(type: "ok" | "error", text: string) {
    setFeedback({ type, text });
    if (type === "ok") {
      setTimeout(() => {
        setFeedback((curr) => (curr?.text === text ? null : curr));
      }, 2800);
    }
  }

  function openScoreEditor(match: Match) {
    if (!isAdmin) return;
    setEditingMatch(match);
    setEditHomeScore(match.home_score ?? 0);
    setEditAwayScore(match.away_score ?? 0);
    setEditHomePenalties(match.home_penalties ?? 0);
    setEditAwayPenalties(match.away_penalties ?? 0);
  }

  function openNewMatchModal() {
    setNewHomeId(players[0]?.id ?? "");
    setNewAwayId(players[1]?.id ?? "");
    setNewHomeScore(0);
    setNewAwayScore(0);
    setNewWithScore(true);
    setShowNewMatchSheet(true);
  }

  function handleSaveMatchScore() {
    if (!editingMatch) return;
    const needsPenalties = editingMatch.stage === "knockout" && editHomeScore === editAwayScore;
    startTransition(async () => {
      const res = await updateMatchScoreAction({
        matchId: editingMatch.id,
        tournamentId: tournament.id,
        homeScore: editHomeScore,
        awayScore: editAwayScore,
        homePenalties: needsPenalties ? editHomePenalties : null,
        awayPenalties: needsPenalties ? editAwayPenalties : null,
      });
      if (!res.ok) {
        showToast("error", res.error ?? "Gagal menyimpan skor.");
        return;
      }
      setEditingMatch(null);
      showToast(
        "ok",
        editingMatch.stage === "knockout"
          ? "Skor tersimpan & bagan diperbarui!"
          : "Skor tersimpan & klasemen diperbarui!"
      );
    });
  }

  function handleResetMatchScore() {
    if (!editingMatch) return;
    startTransition(async () => {
      const res = await updateMatchScoreAction({
        matchId: editingMatch.id,
        tournamentId: tournament.id,
        homeScore: null,
        awayScore: null,
      });
      if (!res.ok) {
        showToast("error", res.error ?? "Gagal reset skor.");
        return;
      }
      setEditingMatch(null);
      showToast("ok", "Skor direset ke belum dimainkan.");
    });
  }

  function handleDeleteMatch() {
    if (!editingMatch) return;
    startTransition(async () => {
      const res = await deleteMatchAction({
        matchId: editingMatch.id,
        tournamentId: tournament.id,
      });
      if (!res.ok) {
        showToast("error", res.error ?? "Gagal menghapus match.");
        return;
      }
      setEditingMatch(null);
      showToast("ok", "Pertandingan dihapus.");
    });
  }

  function handleCreateMatch(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createMatchAction({
        tournamentId: tournament.id,
        homePlayerId: newHomeId,
        awayPlayerId: newAwayId,
        homeScore: newWithScore ? newHomeScore : null,
        awayScore: newWithScore ? newAwayScore : null,
      });
      if (!res.ok) {
        showToast("error", res.error ?? "Gagal menambah pertandingan.");
        return;
      }
      setShowNewMatchSheet(false);
      showToast("ok", newWithScore ? "Skor match baru tersimpan!" : "Match ditambahkan ke jadwal.");
    });
  }

  function handleGenerateSchedule() {
    startTransition(async () => {
      const res = await generateScheduleAction(tournament.id);
      if (!res.ok) {
        showToast("error", res.error ?? "Gagal generate jadwal.");
        return;
      }
      setActiveTab("matches");
      showToast("ok", `${res.data?.count ?? 0} pertandingan otomatis dibuat!`);
    });
  }

  function handleUpdateTournament(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateTournamentAction({
        id: tournament.id,
        title: editTitle,
        date: editDate,
      });
      if (!res.ok) {
        showToast("error", res.error ?? "Gagal update turnamen.");
        return;
      }
      setShowSettingsSheet(false);
      showToast("ok", "Info turnamen diperbarui.");
    });
  }

  function handleToggleStatus() {
    const nextStatus = isOngoing ? "completed" : "ongoing";
    startTransition(async () => {
      const res = await toggleTournamentStatusAction({
        id: tournament.id,
        status: nextStatus,
      });
      if (!res.ok) {
        showToast("error", res.error ?? "Gagal mengubah status.");
        return;
      }
      setShowSettingsSheet(false);
      showToast(
        "ok",
        nextStatus === "completed"
          ? "Turnamen ditandai SELESAI! Juara tercatat di Rekap Bulanan."
          : "Turnamen dibuka kembali."
      );
    });
  }

  function handleAddExistingParticipant(playerId: string) {
    startTransition(async () => {
      const res = await addParticipantToTournamentAction({
        tournamentId: tournament.id,
        playerId,
      });
      if (!res.ok) {
        showToast("error", res.error ?? "Gagal menambah peserta.");
        return;
      }
      showToast("ok", "Peserta ditambahkan ke turnamen.");
    });
  }

  function handleQuickCreateAndAddParticipant() {
    if (!quickPlayerName.trim()) return;
    startTransition(async () => {
      const created = await createPlayerAction({ name: quickPlayerName.trim() });
      if (!created.ok || !created.data) {
        showToast("error", created.error ?? "Gagal menambah pemain.");
        return;
      }
      const added = await addParticipantToTournamentAction({
        tournamentId: tournament.id,
        playerId: created.data.id,
      });
      if (!added.ok) {
        showToast("error", added.error ?? "Gagal memasukkan pemain ke turnamen.");
        return;
      }
      setQuickPlayerName("");
      showToast("ok", `${created.data.name} ikut bergabung!`);
    });
  }

  function handleDeleteTournament() {
    startTransition(async () => {
      const res = await deleteTournamentAction(tournament.id);
      if (res && !res.ok) {
        showToast("error", res.error ?? "Gagal menghapus turnamen.");
      }
    });
  }

  function renderMatchCard(match: Match) {
    const home = match.home_player_id ? playerMap.get(match.home_player_id) : null;
    const away = match.away_player_id ? playerMap.get(match.away_player_id) : null;
    const played = isMatchPlayed(match);

    return (
      <button
        key={match.id}
        type="button"
        disabled={!isAdmin}
        onClick={() => openScoreEditor(match)}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3.5 py-3 text-left transition-colors ${
          isAdmin ? "cursor-pointer hover:border-primary/50" : "cursor-default"
        }`}
      >
        <span className="flex-1 truncate text-right text-sm font-semibold text-text">
          {home ? getPlayerDisplayName(home) : "Pemain"}
        </span>

        {played ? (
          <span className="inline-flex min-w-[74px] shrink-0 items-center justify-center rounded-lg bg-primary px-3 py-1 font-display text-xl font-bold leading-none text-primary-fg shadow-glow tabular-nums">
            {match.home_score} - {match.away_score}
          </span>
        ) : (
          <span className="inline-flex min-w-[74px] shrink-0 items-center justify-center rounded-lg border border-border bg-surface-2 px-3 py-1.5 font-display text-sm font-bold tracking-wider text-text-muted">
            VS
          </span>
        )}

        <span className="flex-1 truncate text-left text-sm font-semibold text-text">
          {away ? getPlayerDisplayName(away) : "Pemain"}
        </span>
      </button>
    );
  }

  const knockoutChampion = isKnockout ? getKnockoutChampion(matches, players) : null;
  const champion = isKnockout
    ? knockoutChampion
      ? { player: knockoutChampion, points: null as number | null }
      : null
    : !isOngoing && playedMatches.length > 0 && standings[0]
      ? { player: standings[0].player, points: standings[0].points }
      : null;

  return (
    <main className={`flex flex-1 flex-col gap-5 pt-5 ${isAdmin ? "pb-28" : "pb-10"}`}>
      {/* Header HUD sesuai mockup referensi */}
      <header className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <Link
                href="/tournaments"
                aria-label="Kembali ke daftar turnamen"
                className="grid size-8 shrink-0 place-items-center rounded-lg border border-border bg-surface text-text-muted transition-colors hover:border-primary/50 hover:text-primary"
              >
                <ArrowLeft className="size-4" />
              </Link>
              <Link
                href="/dashboard"
                className="font-display text-2xl font-bold uppercase leading-none tracking-wide text-text"
              >
                Klasemenku
              </Link>
              {isOngoing ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-success/40 bg-success/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-success">
                  <span className="size-1.5 rounded-full bg-success" />
                  LIVE
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full border border-border bg-surface-2 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  SELESAI
                </span>
              )}
            </div>
            <p className="mt-1.5 truncate text-xs font-medium uppercase tracking-wider text-text-muted">
              {tournament.title} &bull; {formatDateId(tournament.date)} &bull; {players.length}{" "}
              pemain
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <ExportImageButton
              label="PNG"
              onExport={() =>
                isKnockout
                  ? exportKnockoutBracketPng({ tournament, players, matches })
                  : exportTournamentStandingsPng({
                      tournament,
                      standings,
                      playedMatchCount: playedMatches.length,
                    })
              }
            />
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setEditTitle(tournament.title);
                  setEditDate(tournament.date);
                  setConfirmDelete(false);
                  setShowSettingsSheet(true);
                }}
                aria-label="Kelola turnamen"
                className="grid size-10 place-items-center rounded-xl border border-border bg-surface text-text-muted transition-colors hover:border-primary/50 hover:text-primary"
              >
                <Settings2 className="size-4" />
              </button>
            )}
          </div>
        </div>

        {/* Segmented pill tabs */}
        {isKnockout ? (
          <nav className="grid grid-cols-2 rounded-full border border-border bg-surface-2 p-1 text-xs font-bold uppercase tracking-wider">
            <span className="rounded-full bg-primary py-2.5 text-center text-primary-fg shadow-glow">
              Bracket Knockout
            </span>
            <Link
              href={`/recap?month=${monthKey}`}
              className="rounded-full py-2.5 text-center text-text-muted transition-colors hover:text-text"
            >
              Rekap Bulan
            </Link>
          </nav>
        ) : (
          <nav className="grid grid-cols-3 rounded-full border border-border bg-surface-2 p-1 text-xs font-bold uppercase tracking-wider">
            <button
              type="button"
              onClick={() => setActiveTab("standings")}
              className={`rounded-full py-2.5 text-center transition-colors ${
                activeTab === "standings"
                  ? "bg-primary text-primary-fg shadow-glow"
                  : "text-text-muted hover:text-text"
              }`}
            >
              Klasemen
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("matches")}
              className={`rounded-full py-2.5 text-center transition-colors ${
                activeTab === "matches"
                  ? "bg-primary text-primary-fg shadow-glow"
                  : "text-text-muted hover:text-text"
              }`}
            >
              Match ({matches.length})
            </button>
            <Link
              href={`/recap?month=${monthKey}`}
              className="rounded-full py-2.5 text-center text-text-muted transition-colors hover:text-text"
            >
              Rekap Bulan
            </Link>
          </nav>
        )}

        {/* Bar Aksi Cepat Admin: Edit, Selesaikan/Buka, Hapus */}
        {isAdmin && (
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                setEditTitle(tournament.title);
                setEditDate(tournament.date);
                setConfirmDelete(false);
                setShowSettingsSheet(true);
              }}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface text-xs font-semibold text-text-muted transition-colors hover:border-primary/50 hover:text-primary"
            >
              <Pencil className="size-3.5" />
              Edit
            </button>

            <button
              type="button"
              disabled={isPending}
              onClick={handleToggleStatus}
              className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-colors disabled:opacity-50 ${
                isOngoing
                  ? "border-primary/40 bg-primary/15 text-primary hover:bg-primary/25"
                  : "border-border bg-surface text-text-muted hover:border-primary/50 hover:text-text"
              }`}
            >
              {isOngoing ? (
                <>
                  <CheckCircle2 className="size-3.5" />
                  Selesaikan
                </>
              ) : (
                <>
                  <RotateCcw className="size-3.5" />
                  Buka Lagi
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setEditTitle(tournament.title);
                setEditDate(tournament.date);
                setConfirmDelete(true);
                setShowSettingsSheet(true);
              }}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-danger/30 bg-danger/10 text-xs font-semibold text-danger transition-colors hover:bg-danger/20"
            >
              <Trash2 className="size-3.5" />
              Hapus
            </button>
          </div>
        )}
      </header>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
            feedback.type === "error"
              ? "border-danger/40 bg-danger/10 text-danger"
              : "border-primary/40 bg-primary/10 text-primary"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {champion && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3">
          <div className="flex items-center gap-3">
            <Trophy className="size-6 shrink-0 text-warning" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-warning">
                Juara Turnamen
              </p>
              <p className="font-display text-xl font-bold uppercase leading-tight text-text">
                {champion.player.name}
              </p>
            </div>
          </div>
          {champion.points !== null && (
            <span className="font-display text-2xl font-bold text-warning tabular-nums">
              {champion.points} PTS
            </span>
          )}
        </div>
      )}

      {isKnockout ? (
        <KnockoutBracketView
          matches={matches}
          players={players}
          knockoutSize={tournament.knockout_size ?? 4}
          isAdmin={isAdmin}
          onSelectMatch={openScoreEditor}
        />
      ) : activeTab === "standings" ? (
        <div className="flex flex-col gap-5">
          <StandingsTable
            rows={standings}
            isCompleted={!isOngoing}
            hasPlayedMatches={playedMatches.length > 0}
          />

          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <h3 className="font-display text-lg font-bold uppercase tracking-wider text-text">
                  {playedMatches.length > 0 ? "Hasil Terbaru" : "Jadwal Pertandingan"}
                </h3>
                <span className="size-1.5 rounded-full bg-primary" />
              </div>
              {matches.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab("matches")}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Lihat semua ({matches.length})
                </button>
              )}
            </div>

            {playedMatches.length > 0 ? (
              <div className="flex flex-col gap-2.5">
                {playedMatches.slice(0, 5).map(renderMatchCard)}
              </div>
            ) : unplayedMatches.length > 0 ? (
              <div className="flex flex-col gap-2.5">
                {unplayedMatches.slice(0, 5).map(renderMatchCard)}
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-surface p-5 text-center">
                <p className="text-sm text-text-muted">Belum ada pertandingan dicatat.</p>
                {isAdmin && (
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={openNewMatchModal}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-bold uppercase tracking-wider text-primary-fg"
                    >
                      <Plus className="size-4" />
                      Tambah Match
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={handleGenerateSchedule}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-3.5 text-xs font-bold uppercase tracking-wider text-primary"
                    >
                      <Sparkles className="size-4" />
                      Generate Otomatis
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {isAdmin && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={openNewMatchModal}
                className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 text-xs font-bold uppercase tracking-wider text-primary transition-colors hover:bg-primary/20"
              >
                <Plus className="size-4" />
                Match Bebas
              </button>
              <button
                type="button"
                disabled={isPending || players.length < 2}
                onClick={handleGenerateSchedule}
                className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface text-xs font-bold uppercase tracking-wider text-text transition-colors hover:border-primary/50 hover:text-primary disabled:opacity-50"
              >
                <Sparkles className="size-4 text-primary" />
                Auto-Generate
              </button>
            </div>
          )}

          {matches.length === 0 ? (
            <div className="rounded-xl border border-border bg-surface p-6 text-center text-sm text-text-muted">
              Belum ada pertandingan.
              {isAdmin ? " Tambah match bebas atau klik Auto-Generate di atas." : ""}
            </div>
          ) : (
            <>
              {unplayedMatches.length > 0 && (
                <section className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold uppercase tracking-wider text-text">
                      Belum Dimainkan ({unplayedMatches.length})
                    </h3>
                    {isAdmin && (
                      <span className="text-[11px] text-text-muted">Tap match untuk isi skor</span>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    {unplayedMatches.map(renderMatchCard)}
                  </div>
                </section>
              )}

              {playedMatches.length > 0 && (
                <section className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold uppercase tracking-wider text-text-muted">
                      Selesai ({playedMatches.length})
                    </h3>
                    {isAdmin && (
                      <span className="text-[11px] text-text-muted">Tap untuk edit skor</span>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    {playedMatches.map(renderMatchCard)}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      )}

      {/* Sticky Bottom CTA khusus Admin (mode Grup) */}
      {isAdmin && !isKnockout && (
        <div className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-[480px] bg-gradient-to-t from-bg via-bg/95 to-transparent px-4 pb-5 pt-4">
          {isOngoing ? (
            <button
              type="button"
              onClick={openNewMatchModal}
              className="btn-hud flex h-14 w-full items-center justify-center gap-2 bg-primary font-display text-lg font-bold uppercase tracking-wider text-primary-fg shadow-glow"
            >
              <Plus className="size-5" />
              Input Skor
            </button>
          ) : (
            <button
              type="button"
              disabled={isPending}
              onClick={handleToggleStatus}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface font-display text-base font-bold uppercase tracking-wider text-text-muted transition-colors hover:border-primary/50 hover:text-primary"
            >
              <RotateCcw className="size-4" />
              Buka Kembali Turnamen
            </button>
          )}
        </div>
      )}

      {/* Bottom Sheet: Edit Skor Match Existing */}
      {editingMatch && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/70 backdrop-blur-xs"
          onClick={() => setEditingMatch(null)}
        >
          <div
            className="w-full max-w-[480px] rounded-t-2xl border-t border-border bg-surface p-5 pb-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-xl font-bold uppercase tracking-wider text-text">
                Input Skor Match
              </h3>
              <button
                type="button"
                onClick={() => setEditingMatch(null)}
                aria-label="Tutup"
                className="grid size-9 place-items-center rounded-lg border border-border bg-surface-2 text-text-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <ScoreStepper
                label={
                  (editingMatch.home_player_id
                    ? playerMap.get(editingMatch.home_player_id)?.name
                    : null) ?? "Home"
                }
                value={editHomeScore}
                onChange={setEditHomeScore}
              />
              <ScoreStepper
                label={
                  (editingMatch.away_player_id
                    ? playerMap.get(editingMatch.away_player_id)?.name
                    : null) ?? "Away"
                }
                value={editAwayScore}
                onChange={setEditAwayScore}
              />
            </div>

            {editingMatch.stage === "knockout" && editHomeScore === editAwayScore && (
              <div className="mt-4 rounded-xl border border-warning/40 bg-warning/10 p-3.5">
                <p className="mb-2.5 text-center font-display text-sm font-bold uppercase tracking-wider text-warning">
                  Skor Seri — Isi Adu Penalti
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <ScoreStepper
                    label="Penalti 1"
                    value={editHomePenalties}
                    onChange={setEditHomePenalties}
                  />
                  <ScoreStepper
                    label="Penalti 2"
                    value={editAwayPenalties}
                    onChange={setEditAwayPenalties}
                  />
                </div>
                {editHomePenalties === editAwayPenalties && (
                  <p className="mt-2 text-center text-xs text-danger">
                    Skor penalti harus ada pemenang (tidak boleh seri).
                  </p>
                )}
              </div>
            )}

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                disabled={isPending}
                onClick={handleSaveMatchScore}
                className="btn-hud flex h-13 w-full items-center justify-center gap-2 bg-primary font-display text-lg font-bold uppercase tracking-wider text-primary-fg shadow-glow disabled:opacity-50"
              >
                {isPending ? "Menyimpan..." : "Simpan Skor"}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isPending || !isMatchPlayed(editingMatch)}
                  onClick={handleResetMatchScore}
                  className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-2 text-xs font-semibold text-text-muted hover:text-text disabled:opacity-40"
                >
                  <RotateCcw className="size-3.5" />
                  Reset Skor
                </button>
                {editingMatch.stage !== "knockout" && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={handleDeleteMatch}
                    className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-danger/40 bg-danger/10 text-xs font-semibold text-danger hover:bg-danger/20 disabled:opacity-40"
                  >
                    <Trash2 className="size-3.5" />
                    Hapus Match
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Sheet: Tambah Match Bebas + Skor Cepat */}
      {showNewMatchSheet && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/70 backdrop-blur-xs"
          onClick={() => setShowNewMatchSheet(false)}
        >
          <form
            onSubmit={handleCreateMatch}
            className="w-full max-w-[480px] rounded-t-2xl border-t border-border bg-surface p-5 pb-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-xl font-bold uppercase tracking-wider text-text">
                Catat Pertandingan
              </h3>
              <button
                type="button"
                onClick={() => setShowNewMatchSheet(false)}
                aria-label="Tutup"
                className="grid size-9 place-items-center rounded-lg border border-border bg-surface-2 text-text-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                  Pemain 1
                </label>
                <select
                  value={newHomeId}
                  onChange={(e) => setNewHomeId(e.target.value)}
                  className="h-11 rounded-xl border border-border bg-surface-2 px-3 text-sm font-semibold text-text focus:border-primary focus:outline-none"
                >
                  {players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                  Pemain 2
                </label>
                <select
                  value={newAwayId}
                  onChange={(e) => setNewAwayId(e.target.value)}
                  className="h-11 rounded-xl border border-border bg-surface-2 px-3 text-sm font-semibold text-text focus:border-primary focus:outline-none"
                >
                  {players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {newHomeId && newHomeId === newAwayId && (
              <p className="mt-2 text-xs text-danger">Pilih dua pemain yang berbeda.</p>
            )}

            <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-text-muted">
              <input
                type="checkbox"
                checked={newWithScore}
                onChange={(e) => setNewWithScore(e.target.checked)}
                className="size-4 accent-primary"
              />
              Langsung isi skor pertandingan sekarang
            </label>

            {newWithScore && (
              <div className="mt-3 grid grid-cols-2 gap-4">
                <ScoreStepper
                  label={playerMap.get(newHomeId)?.name ?? "Pemain 1"}
                  value={newHomeScore}
                  onChange={setNewHomeScore}
                />
                <ScoreStepper
                  label={playerMap.get(newAwayId)?.name ?? "Pemain 2"}
                  value={newAwayScore}
                  onChange={setNewAwayScore}
                />
              </div>
            )}

            <button
              type="submit"
              disabled={isPending || !newHomeId || !newAwayId || newHomeId === newAwayId}
              className="btn-hud mt-5 flex h-13 w-full items-center justify-center gap-2 bg-primary font-display text-lg font-bold uppercase tracking-wider text-primary-fg shadow-glow disabled:opacity-50"
            >
              {isPending
                ? "Menyimpan..."
                : newWithScore
                  ? "Simpan Skor"
                  : "Tambah ke Jadwal"}
            </button>
          </form>
        </div>
      )}

      {/* Bottom Sheet: Kelola Turnamen (Admin) */}
      {showSettingsSheet && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/70 backdrop-blur-xs"
          onClick={() => setShowSettingsSheet(false)}
        >
          <div
            className="max-h-[88dvh] w-full max-w-[480px] overflow-y-auto rounded-t-2xl border-t border-border bg-surface p-5 pb-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-xl font-bold uppercase tracking-wider text-text">
                Kelola Turnamen
              </h3>
              <button
                type="button"
                onClick={() => setShowSettingsSheet(false)}
                aria-label="Tutup"
                className="grid size-9 place-items-center rounded-lg border border-border bg-surface-2 text-text-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex flex-col gap-5">
              {/* Status Turnamen */}
              <button
                type="button"
                disabled={isPending}
                onClick={handleToggleStatus}
                className={`flex h-12 w-full items-center justify-center gap-2 rounded-xl border font-display text-base font-bold uppercase tracking-wider transition-colors ${
                  isOngoing
                    ? "border-primary bg-primary/15 text-primary hover:bg-primary/25"
                    : "border-border bg-surface-2 text-text hover:border-primary/50"
                }`}
              >
                {isOngoing ? (
                  <>
                    <CheckCircle2 className="size-5" />
                    Tandai Turnamen Selesai
                  </>
                ) : (
                  <>
                    <RotateCcw className="size-4" />
                    Buka Kembali (Live)
                  </>
                )}
              </button>

              {/* Edit Judul & Tanggal */}
              <form
                onSubmit={handleUpdateTournament}
                className="flex flex-col gap-2.5 border-t border-border pt-4"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-text-muted">
                  Edit Info Turnamen
                </p>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="h-11 rounded-xl border border-border bg-surface-2 px-3 text-sm text-text focus:border-primary focus:outline-none"
                />
                <input
                  type="date"
                  required
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="h-11 rounded-xl border border-border bg-surface-2 px-3 text-sm text-text focus:border-primary focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isPending}
                  className="h-10 rounded-xl bg-surface-2 text-xs font-bold uppercase tracking-wider text-primary hover:bg-primary/15"
                >
                  Simpan Perubahan Info
                </button>
              </form>

              {/* Tambah Peserta Susulan */}
              <div className="flex flex-col gap-2.5 border-t border-border pt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-text-muted">
                  Tambah Peserta Susulan
                </p>
                {availableToAdd.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {availableToAdd.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        disabled={isPending}
                        onClick={() => handleAddExistingParticipant(p.id)}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-border bg-surface-2 px-2.5 text-xs font-semibold text-text hover:border-primary hover:text-primary"
                      >
                        <Plus className="size-3.5" />
                        {p.name}
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={quickPlayerName}
                    onChange={(e) => setQuickPlayerName(e.target.value)}
                    placeholder="Pemain baru belum terdaftar..."
                    maxLength={50}
                    className="h-10 flex-1 rounded-xl border border-border bg-surface-2 px-3 text-xs text-text placeholder:text-text-muted/60 focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={isPending || !quickPlayerName.trim()}
                    onClick={handleQuickCreateAndAddParticipant}
                    className="inline-flex h-10 items-center gap-1 rounded-xl border border-primary/40 bg-primary/10 px-3 text-xs font-bold text-primary disabled:opacity-40"
                  >
                    <UserPlus className="size-3.5" />
                    Tambah
                  </button>
                </div>
              </div>

              {/* Hapus Turnamen */}
              <div className="border-t border-border pt-4">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-danger/30 bg-danger/10 text-xs font-bold uppercase tracking-wider text-danger hover:bg-danger/20"
                  >
                    <Trash2 className="size-4" />
                    Hapus Turnamen
                  </button>
                ) : (
                  <div className="flex flex-col gap-2 rounded-xl border border-danger/50 bg-danger/10 p-3">
                    <p className="text-xs font-medium text-danger">
                      Yakin hapus turnamen &amp; seluruh skornya? Aksi ini tidak bisa dibatalkan.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="h-9 rounded-lg border border-border bg-surface text-xs font-semibold text-text"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={handleDeleteTournament}
                        className="h-9 rounded-lg bg-danger text-xs font-bold text-white"
                      >
                        Ya, Hapus
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function ScoreStepper({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-border bg-surface-2 p-3">
      <span className="max-w-full truncate text-xs font-bold uppercase tracking-wider text-text-muted">
        {label}
      </span>

      <input
        type="number"
        inputMode="numeric"
        min={0}
        max={99}
        value={value}
        onChange={(e) => {
          const parsed = Number.parseInt(e.target.value, 10);
          onChange(Number.isNaN(parsed) ? 0 : Math.max(0, Math.min(99, parsed)));
        }}
        className="w-20 bg-transparent text-center font-display text-5xl font-bold text-primary focus:outline-none tabular-nums"
      />

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(Math.max(0, value - 1))}
          aria-label={`Kurangi skor ${label}`}
          className="grid size-12 place-items-center rounded-xl border border-border bg-surface text-text transition-colors active:scale-95 hover:border-primary/50"
        >
          <Minus className="size-5" />
        </button>
        <button
          type="button"
          onClick={() => onChange(Math.min(99, value + 1))}
          aria-label={`Tambah skor ${label}`}
          className="grid size-12 place-items-center rounded-xl border border-primary/40 bg-primary/15 text-primary transition-colors active:scale-95 hover:bg-primary/25"
        >
          <Plus className="size-5" />
        </button>
      </div>
    </div>
  );
}
