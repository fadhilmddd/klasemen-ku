"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Plus, Sparkles, Trophy, UserPlus } from "lucide-react";
import { createPlayerAction } from "@/app/actions/players";
import { createTournamentAction } from "@/app/actions/tournaments";
import type { Player } from "@/lib/types";

interface NewTournamentFormProps {
  initialPlayers: Player[];
  defaultDate: string;
}

export function NewTournamentForm({ initialPlayers, defaultDate }: NewTournamentFormProps) {
  const [players, setPlayers] = useState<Player[]>(initialPlayers);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [selectedIds, setSelectedIds] = useState<string[]>(
    initialPlayers.map((p) => p.id)
  );
  const [autoGenerateSchedule, setAutoGenerateSchedule] = useState(false);

  const [quickName, setQuickName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isAddingPlayer, startAddPlayer] = useTransition();

  function togglePlayer(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleQuickAddPlayer() {
    if (!quickName.trim()) return;
    setError(null);
    startAddPlayer(async () => {
      const res = await createPlayerAction({ name: quickName.trim() });
      if (!res.ok || !res.data) {
        setError(res.error ?? "Gagal menambah pemain baru.");
        return;
      }
      setPlayers((prev) =>
        [...prev, res.data!].sort((a, b) => a.name.localeCompare(b.name, "id"))
      );
      setSelectedIds((prev) => [...prev, res.data!.id]);
      setQuickName("");
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (selectedIds.length < 2) {
      setError("Pilih minimal 2 peserta untuk membuat turnamen.");
      return;
    }

    startTransition(async () => {
      const res = await createTournamentAction({
        title,
        date,
        playerIds: selectedIds,
        autoGenerateSchedule,
      });
      if (res && !res.ok) {
        setError(res.error ?? "Gagal membuat turnamen.");
      }
    });
  }

  const allSelected = players.length > 0 && selectedIds.length === players.length;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 pb-28 pt-5">
      <div className="flex items-center justify-between">
        <Link
          href="/tournaments"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-4" />
          Turnamen
        </Link>
        <span className="font-display text-base font-bold uppercase tracking-wider text-primary">
          Buat Turnamen
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-xs font-medium text-danger"
        >
          {error}
        </div>
      )}

      <section className="hud-card flex flex-col gap-4 p-4">
        <div className="flex items-center gap-2">
          <span className="h-4 w-1 rounded-full bg-primary" />
          <h1 className="font-display text-lg font-bold uppercase tracking-wider">
            Info Turnamen
          </h1>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="title"
            className="text-xs font-semibold uppercase tracking-wider text-text-muted"
          >
            Judul Turnamen
          </label>
          <input
            id="title"
            type="text"
            required
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: PES Malam Minggu #12"
            className="h-12 rounded-xl border border-border bg-surface-2 px-3.5 text-sm text-text placeholder:text-text-muted/60 focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="date"
            className="text-xs font-semibold uppercase tracking-wider text-text-muted"
          >
            Tanggal (Acuan Rekap Bulanan)
          </label>
          <input
            id="date"
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-12 rounded-xl border border-border bg-surface-2 px-3.5 text-sm text-text focus:border-primary focus:outline-none"
          />
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold uppercase tracking-wider">
              Peserta ({selectedIds.length} dipilih)
            </h2>
            <p className="text-xs text-text-muted">Minimal 2 pemain. Bisa ditambah lagi nanti.</p>
          </div>
          {players.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedIds(allSelected ? [] : players.map((p) => p.id))}
              className="rounded-lg border border-border bg-surface-2 px-2.5 py-1 text-[11px] font-semibold text-text-muted hover:border-primary/50 hover:text-primary"
            >
              {allSelected ? "Kosongkan" : "Pilih Semua"}
            </button>
          )}
        </div>

        {players.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-text-muted">
            Belum ada pemain di daftar master. Tambahkan cepat di bawah!
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {players.map((player) => {
              const selected = selectedIds.includes(player.id);
              return (
                <button
                  key={player.id}
                  type="button"
                  onClick={() => togglePlayer(player.id)}
                  className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-medium transition-colors ${
                    selected
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border bg-surface-2 text-text-muted hover:text-text"
                  }`}
                >
                  {selected && <Check className="size-3.5" />}
                  <span>{player.name}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-1 flex gap-2 border-t border-border pt-3">
          <input
            type="text"
            value={quickName}
            onChange={(e) => setQuickName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleQuickAddPlayer();
              }
            }}
            placeholder="Tambah pemain baru cepat..."
            maxLength={50}
            className="h-11 flex-1 rounded-xl border border-border bg-surface-2 px-3 text-sm text-text placeholder:text-text-muted/60 focus:border-primary focus:outline-none"
          />
          <button
            type="button"
            disabled={isAddingPlayer || !quickName.trim()}
            onClick={handleQuickAddPlayer}
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-3.5 text-xs font-bold uppercase tracking-wider text-primary transition-colors hover:bg-primary/20 disabled:opacity-50"
          >
            <UserPlus className="size-4" />
            Tambah
          </button>
        </div>
      </section>

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary/40">
        <input
          type="checkbox"
          checked={autoGenerateSchedule}
          onChange={(e) => setAutoGenerateSchedule(e.target.checked)}
          className="mt-0.5 size-5 accent-primary"
        />
        <div className="flex flex-col gap-0.5">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-text">
            <Sparkles className="size-4 text-primary" />
            Generate jadwal otomatis (opsional)
          </span>
          <span className="text-xs text-text-muted">
            Otomatis buatkan jadwal semua ketemu semua 1x. Kalau dibiarkan mati, kamu bisa tambah
            match bebas atau generate belakangan.
          </span>
        </div>
      </label>

      <div className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-[480px] bg-gradient-to-t from-bg via-bg/95 to-transparent px-4 pb-5 pt-4">
        <button
          type="submit"
          disabled={isPending || !title.trim() || selectedIds.length < 2}
          className="btn-hud flex h-14 w-full items-center justify-center gap-2 bg-primary font-display text-lg font-bold uppercase tracking-wider text-primary-fg shadow-glow transition-opacity disabled:opacity-50"
        >
          {isPending ? (
            "Membuat Turnamen..."
          ) : (
            <>
              <Trophy className="size-5" />
              Mulai Turnamen
              <Plus className="hidden" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
