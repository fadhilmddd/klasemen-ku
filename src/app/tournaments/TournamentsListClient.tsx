"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Trophy,
  Users,
  X,
} from "lucide-react";
import {
  deleteTournamentAction,
  toggleTournamentStatusAction,
  updateTournamentAction,
} from "@/app/actions/tournaments";
import { formatDateId } from "@/lib/format";
import type { TournamentSummary } from "@/lib/types";

interface TournamentsListClientProps {
  tournaments: TournamentSummary[];
  isAdmin: boolean;
}

type FilterStatus = "all" | "ongoing" | "completed";

export function TournamentsListClient({ tournaments, isAdmin }: TournamentsListClientProps) {
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [feedback, setFeedback] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  // Modal Edit Turnamen
  const [editing, setEditing] = useState<TournamentSummary | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDate, setEditDate] = useState("");

  // Modal Konfirmasi Hapus
  const [deleting, setDeleting] = useState<TournamentSummary | null>(null);

  const filtered = tournaments.filter((t) => (filter === "all" ? true : t.status === filter));

  function showToast(type: "ok" | "error", text: string) {
    setFeedback({ type, text });
    if (type === "ok") {
      setTimeout(() => {
        setFeedback((curr) => (curr?.text === text ? null : curr));
      }, 2800);
    }
  }

  function openEditModal(t: TournamentSummary) {
    setEditing(t);
    setEditTitle(t.title);
    setEditDate(t.date);
  }

  function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    startTransition(async () => {
      const res = await updateTournamentAction({
        id: editing.id,
        title: editTitle,
        date: editDate,
      });
      if (!res.ok) {
        showToast("error", res.error ?? "Gagal mengubah turnamen.");
        return;
      }
      setEditing(null);
      showToast("ok", "Turnamen berhasil diperbarui!");
    });
  }

  function handleToggleStatus(t: TournamentSummary) {
    const nextStatus = t.status === "ongoing" ? "completed" : "ongoing";
    startTransition(async () => {
      const res = await toggleTournamentStatusAction({
        id: t.id,
        status: nextStatus,
      });
      if (!res.ok) {
        showToast("error", res.error ?? "Gagal mengubah status turnamen.");
        return;
      }
      showToast(
        "ok",
        nextStatus === "completed"
          ? `"${t.title}" ditandai SELESAI!`
          : `"${t.title}" dibuka kembali (LIVE).`
      );
    });
  }

  function handleConfirmDelete() {
    if (!deleting) return;
    const title = deleting.title;
    startTransition(async () => {
      const res = await deleteTournamentAction(deleting.id, false);
      if (!res.ok) {
        showToast("error", res.error ?? "Gagal menghapus turnamen.");
        return;
      }
      setDeleting(null);
      showToast("ok", `Turnamen "${title}" dihapus.`);
    });
  }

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
              <div
                key={t.id}
                className="flex flex-col rounded-xl border border-border bg-surface transition-colors hover:border-primary/40"
              >
                <Link href={`/tournaments/${t.id}`} className="group flex flex-col gap-3 p-4">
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
                        <span className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                          {t.format === "knockout" ? "KNOCKOUT" : "GRUP"}
                        </span>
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

                {isAdmin && (
                  <div className="grid grid-cols-3 gap-1.5 border-t border-border bg-surface-2/50 px-3 py-2">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => openEditModal(t)}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-surface text-xs font-semibold text-text-muted transition-colors hover:border-primary/50 hover:text-primary"
                    >
                      <Pencil className="size-3.5" />
                      Edit
                    </button>

                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleToggleStatus(t)}
                      className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                        isLive
                          ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/20"
                          : "border-border bg-surface text-text-muted hover:border-primary/50 hover:text-text"
                      }`}
                    >
                      {isLive ? (
                        <>
                          <CheckCircle2 className="size-3.5" />
                          Selesai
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
                      disabled={isPending}
                      onClick={() => setDeleting(t)}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-danger/30 bg-danger/10 text-xs font-semibold text-danger transition-colors hover:bg-danger/20"
                    >
                      <Trash2 className="size-3.5" />
                      Hapus
                    </button>
                  </div>
                )}
              </div>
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

      {/* Bottom Sheet: Edit Turnamen */}
      {editing && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/70 backdrop-blur-xs"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-[480px] rounded-t-2xl border-t border-border bg-surface p-5 pb-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-xl font-bold uppercase tracking-wider text-text">
                Edit Turnamen
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Tutup"
                className="grid size-9 place-items-center rounded-lg border border-border bg-surface-2 text-text-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Judul Turnamen
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="h-12 rounded-xl border border-border bg-surface-2 px-3.5 text-sm text-text focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Tanggal Turnamen
                </label>
                <input
                  type="date"
                  required
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="h-12 rounded-xl border border-border bg-surface-2 px-3.5 text-sm text-text focus:border-primary focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isPending || !editTitle.trim()}
                className="btn-hud mt-2 flex h-12 w-full items-center justify-center bg-primary font-display text-lg font-bold uppercase tracking-wider text-primary-fg shadow-glow disabled:opacity-50"
              >
                {isPending ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bottom Sheet: Konfirmasi Hapus Turnamen */}
      {deleting && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/70 backdrop-blur-xs"
          onClick={() => setDeleting(null)}
        >
          <div
            className="w-full max-w-[480px] rounded-t-2xl border-t border-border bg-surface p-5 pb-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-xl font-bold uppercase tracking-wider text-danger">
                Hapus Turnamen?
              </h3>
              <button
                type="button"
                onClick={() => setDeleting(null)}
                aria-label="Tutup"
                className="grid size-9 place-items-center rounded-lg border border-border bg-surface-2 text-text-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <p className="text-sm text-text-muted">
              Turnamen <strong className="text-text">{deleting.title}</strong> beserta seluruh skor
              pertandingannya akan dihapus permanen dan tidak bisa dikembalikan.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setDeleting(null)}
                className="h-12 rounded-xl border border-border bg-surface-2 text-sm font-semibold text-text"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleConfirmDelete}
                className="h-12 rounded-xl bg-danger text-sm font-bold text-white disabled:opacity-50"
              >
                {isPending ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
