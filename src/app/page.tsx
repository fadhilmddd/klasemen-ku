import { Trophy, Share2, Plus } from "lucide-react";

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col gap-6 pb-28 pt-6">
      <header className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-3xl font-bold uppercase tracking-wide">Klasemenku</h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-success/40 bg-success/10 px-2.5 py-0.5 text-xs font-semibold text-success">
              <span className="size-1.5 rounded-full bg-success" />
              LIVE
            </span>
          </div>
          <p className="mt-1 text-sm text-text-muted">Rekap turnamen PES rumahan</p>
        </div>
        <button
          type="button"
          aria-label="Bagikan"
          className="grid size-11 place-items-center rounded-xl border border-border bg-surface text-text-muted"
        >
          <Share2 className="size-5" />
        </button>
      </header>

      <nav className="grid grid-cols-3 rounded-full border border-border bg-surface-2 p-1 text-sm font-semibold">
        <span className="rounded-full bg-primary py-2 text-center text-primary-fg">KLASEMEN</span>
        <span className="py-2 text-center text-text-muted">PERTANDINGAN</span>
        <span className="py-2 text-center text-text-muted">REKAP BULAN</span>
      </nav>

      <section className="hud-card p-6 text-center">
        <Trophy className="mx-auto size-10 text-warning" />
        <h2 className="mt-3 font-display text-xl font-bold uppercase">Belum ada turnamen</h2>
        <p className="mt-1 text-sm text-text-muted">
          Buat turnamen pertama, tambah pemain, lalu input skor setiap match.
        </p>
      </section>

      <div className="fixed inset-x-0 bottom-0 mx-auto w-full max-w-[480px] px-4 pb-5">
        <button
          type="button"
          className="btn-hud flex h-14 w-full items-center justify-center gap-2 bg-primary font-display text-lg font-bold uppercase text-primary-fg shadow-glow"
        >
          <Plus className="size-5" />
          Input Skor
        </button>
      </div>
    </main>
  );
}
