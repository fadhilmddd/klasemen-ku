import Link from "next/link";
import { ArrowLeft, Trophy } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 py-12 text-center">
      <div className="hud-card flex w-full flex-col items-center gap-3 p-7">
        <Trophy className="size-10 text-text-muted/60" />
        <h1 className="font-display text-3xl font-bold uppercase tracking-wider text-primary">
          404 · Tidak Ditemukan
        </h1>
        <p className="text-sm text-text-muted">
          Halaman atau turnamen yang kamu cari tidak ada atau sudah dihapus.
        </p>
        <Link
          href="/"
          className="mt-2 inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 font-display text-base font-bold uppercase tracking-wider text-primary-fg shadow-glow"
        >
          <ArrowLeft className="size-4" />
          Kembali ke Beranda
        </Link>
      </div>
    </main>
  );
}
