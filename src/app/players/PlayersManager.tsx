"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Archive, Check, Pencil, Plus, RotateCcw, User, X } from "lucide-react";
import {
  createPlayerAction,
  togglePlayerActiveAction,
  updatePlayerAction,
} from "@/app/actions/players";
import type { Player } from "@/lib/types";

interface PlayersManagerProps {
  initialPlayers: Player[];
  isAdmin: boolean;
}

export function PlayersManager({ initialPlayers, isAdmin }: PlayersManagerProps) {
  const [players, setPlayers] = useState<Player[]>(initialPlayers);
  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editNickname, setEditNickname] = useState("");
  const [isPending, startTransition] = useTransition();

  const activePlayers = players.filter((p) => p.is_active);
  const archivedPlayers = players.filter((p) => !p.is_active);

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createPlayerAction({ name, nickname });
      if (!res.ok || !res.data) {
        setError(res.error ?? "Gagal menambah pemain.");
        return;
      }
      setPlayers((prev) =>
        [...prev, res.data!].sort((a, b) => a.name.localeCompare(b.name, "id"))
      );
      setName("");
      setNickname("");
    });
  }

  function startEdit(player: Player) {
    setEditingId(player.id);
    setEditName(player.name);
    setEditNickname(player.nickname ?? "");
    setError(null);
  }

  function handleSaveEdit(id: string) {
    setError(null);
    startTransition(async () => {
      const res = await updatePlayerAction({ id, name: editName, nickname: editNickname });
      if (!res.ok || !res.data) {
        setError(res.error ?? "Gagal menyimpan perubahan.");
        return;
      }
      setPlayers((prev) =>
        prev
          .map((p) => (p.id === id ? res.data! : p))
          .sort((a, b) => a.name.localeCompare(b.name, "id"))
      );
      setEditingId(null);
    });
  }

  function handleToggleActive(player: Player) {
    setError(null);
    const nextActive = !player.is_active;
    startTransition(async () => {
      const res = await togglePlayerActiveAction({ id: player.id, isActive: nextActive });
      if (!res.ok) {
        setError(res.error ?? "Gagal mengubah status pemain.");
        return;
      }
      setPlayers((prev) =>
        prev.map((p) => (p.id === player.id ? { ...p, is_active: nextActive } : p))
      );
    });
  }

  return (
    <div className="flex flex-col gap-5 pb-10">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-xs font-medium text-danger"
        >
          {error}
        </div>
      )}

      {isAdmin && (
        <form onSubmit={handleAdd} className="hud-card flex flex-col gap-3 p-4">
          <div className="flex items-center gap-2">
            <span className="h-4 w-1 rounded-full bg-primary" />
            <h2 className="font-display text-base font-bold uppercase tracking-wider">
              Tambah Pemain Baru
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama pemain (wajib)"
              maxLength={50}
              required
              className="h-11 rounded-xl border border-border bg-surface-2 px-3.5 text-sm text-text placeholder:text-text-muted/60 focus:border-primary focus:outline-none"
            />
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Panggilan / inisial (opsional)"
              maxLength={20}
              className="h-11 rounded-xl border border-border bg-surface-2 px-3.5 text-sm text-text placeholder:text-text-muted/60 focus:border-primary focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isPending || !name.trim()}
            className="btn-hud flex h-11 items-center justify-center gap-1.5 bg-primary font-display text-base font-bold uppercase tracking-wider text-primary-fg shadow-glow transition-opacity disabled:opacity-50"
          >
            <Plus className="size-4" />
            {isPending ? "Menyimpan..." : "Simpan Pemain"}
          </button>
        </form>
      )}

      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold uppercase tracking-wider text-text">
            Pemain Aktif ({activePlayers.length})
          </h2>
          <span className="text-[11px] text-text-muted">Dipakai lintas turnamen</span>
        </div>

        {activePlayers.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface p-6 text-center text-sm text-text-muted">
            Belum ada pemain terdaftar.
            {isAdmin ? " Tambahkan teman mabar kamu di atas!" : ""}
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {activePlayers.map((player) => {
              const isEditing = editingId === player.id;
              return (
                <li
                  key={player.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3.5 py-3"
                >
                  {isEditing ? (
                    <div className="flex flex-1 flex-col gap-2">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          maxLength={50}
                          className="h-10 rounded-lg border border-border bg-surface-2 px-2.5 text-sm text-text focus:border-primary focus:outline-none"
                        />
                        <input
                          type="text"
                          value={editNickname}
                          onChange={(e) => setEditNickname(e.target.value)}
                          placeholder="Panggilan"
                          maxLength={20}
                          className="h-10 rounded-lg border border-border bg-surface-2 px-2.5 text-sm text-text placeholder:text-text-muted/60 focus:border-primary focus:outline-none"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex h-9 items-center gap-1 rounded-lg border border-border bg-surface-2 px-3 text-xs font-semibold text-text-muted"
                        >
                          <X className="size-3.5" />
                          Batal
                        </button>
                        <button
                          type="button"
                          disabled={isPending || !editName.trim()}
                          onClick={() => handleSaveEdit(player.id)}
                          className="inline-flex h-9 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-bold text-primary-fg disabled:opacity-50"
                        >
                          <Check className="size-3.5" />
                          Simpan
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <Link
                        href={`/players/${player.id}`}
                        className="group flex min-w-0 flex-1 items-center gap-3"
                      >
                        <div className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-surface-2 font-display text-sm font-bold uppercase text-primary transition-colors group-hover:border-primary/50">
                          {(player.nickname || player.name).slice(0, 2)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-text transition-colors group-hover:text-primary">
                            {player.name}
                          </p>
                          {player.nickname && (
                            <p className="truncate text-xs text-text-muted">
                              Panggilan: {player.nickname}
                            </p>
                          )}
                        </div>
                      </Link>

                      {isAdmin && (
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEdit(player)}
                            aria-label={`Edit ${player.name}`}
                            className="grid size-9 place-items-center rounded-lg border border-border bg-surface-2 text-text-muted transition-colors hover:border-primary/50 hover:text-primary"
                          >
                            <Pencil className="size-4" />
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleToggleActive(player)}
                            aria-label={`Arsipkan ${player.name}`}
                            title="Arsipkan pemain"
                            className="grid size-9 place-items-center rounded-lg border border-border bg-surface-2 text-text-muted transition-colors hover:border-danger/50 hover:text-danger"
                          >
                            <Archive className="size-4" />
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {archivedPlayers.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-text-muted">
            Diarsipkan ({archivedPlayers.length})
          </h2>
          <ul className="flex flex-col gap-2 opacity-75">
            {archivedPlayers.map((player) => (
              <li
                key={player.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface/60 px-3.5 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <User className="size-4 shrink-0 text-text-muted" />
                  <span className="truncate text-sm text-text-muted">{player.name}</span>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleToggleActive(player)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface-2 px-2.5 text-xs font-semibold text-text-muted transition-colors hover:border-primary/50 hover:text-primary"
                  >
                    <RotateCcw className="size-3.5" />
                    Aktifkan
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
