import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Download,
  Flame,
  Gamepad2,
  Lock,
  Sparkles,
  Trophy,
  UserPlus,
} from "lucide-react";
import { LandingPreviewCarousel } from "@/components/LandingPreviewCarousel";

export const metadata = {
  title: "Klasemenku — Rekap Turnamen PES Tongkrongan Lo, Otomatis",
  description:
    "Aplikasi web mobile-first buat nyatet turnamen PES di rumah: klasemen grup otomatis, rekap bulanan, profil & form pemain, dan export PNG siap kirim ke grup WA.",
};

const FEATURES = [
  {
    icon: Trophy,
    title: "Klasemen Grup Otomatis",
    desc: "Poin (3/1/0), selisih gol, sampai tie-breaker standar bola langsung ke-hitung otomatis tiap skor masuk.",
  },
  {
    icon: Gamepad2,
    title: "Input Skor Sat-Set di HP",
    desc: "Tombol + / − gede ramah satu tangan. Mau tambah match bebas atau auto-generate jadwal round-robin, tinggal klik.",
  },
  {
    icon: BarChart3,
    title: "Rekap Bulanan & Highlight",
    desc: "Ketahuan siapa Pemain Terbaik, Juara Terbanyak 🏆, Top Skor 🔥, sampai Lumbung Gol buat bahan ledekan di grup WA.",
  },
  {
    icon: Flame,
    title: "Profil & Form 5 Match",
    desc: "Klik nama teman lo buat lihat form 5 match terakhir (W/D/L), win streak aktif, rekor streak, dan histori pertandingannya.",
  },
  {
    icon: Download,
    title: "Export Gambar PNG",
    desc: "1 klik langsung jadi kartu klasemen atau rekap bulanan bergaya HUD—tinggal kirim ke grup WA atau WA Story.",
  },
  {
    icon: Lock,
    title: "Privat Per Akun",
    desc: "Semua daftar pemain & turnamen lo terkunci khusus di akun lo sendiri. Nggak bakal kecampur atau diintip orang lain.",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Daftar Akun Gratis",
    desc: "Bikin akun dalam 10 detik, langsung dapet workspace privat buat tongkrongan lo.",
  },
  {
    num: "02",
    title: "Tambah Teman & Turnamen",
    desc: "Masukin daftar pemain tetap sekali aja, abis itu tiap mabar tinggal centang yang hadir.",
  },
  {
    num: "03",
    title: "Input Skor & Pamer PNG",
    desc: "Tiap kelar match tinggal tap skor—klasemen & rekap bulanan langsung update, tinggal export PNG.",
  },
];

const FAQS = [
  {
    q: "Ini beneran gratis?",
    a: "Iya, 100% gratis tanpa kartu kredit. Tinggal daftar dan langsung pakai buat mabar PES bareng tongkrongan lo.",
  },
  {
    q: "Data turnamen gw keliatan orang lain nggak?",
    a: "Nggak. Setiap akun punya data pemain, turnamen, dan skor yang terisolasi penuh. Cuma lo yang bisa akses akun lo.",
  },
  {
    q: "Enak dibuka di HP pas lagi megang stik?",
    a: "Emang didesain khusus mobile-first dark mode biar nggak silau pas mabar malem dan tombolnya gede gampang dipencet.",
  },
];

export default function LandingPage() {
  return (
    <main className="flex flex-1 flex-col gap-10 pb-14 pt-5">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Trophy className="size-5 text-primary" />
          <span className="font-display text-2xl font-bold uppercase tracking-wider text-text">
            Klasemenku
          </span>
        </div>
      </header>

      {/* Hero Section */}
      <section className="flex flex-col gap-4">
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-primary">
          <Sparkles className="size-3.5" />
          Gratis &bull; Mobile-First &bull; Privat
        </span>

        <h1 className="font-display text-4xl font-bold uppercase leading-[1.08] tracking-wide text-text">
          Biar Nggak Ada yang Ngeles Soal{" "}
          <span className="text-primary">Siapa Juara.</span>
        </h1>

        <p className="text-sm leading-relaxed text-text-muted">
          Klasemen, form 5 laga terakhir, sampai rekap bulanan, semua kecatat rapi. Export jadi
          gambar, kirim ke grup WA.
        </p>

        <div className="mt-1 flex flex-col gap-2.5">
          <Link
            href="/register"
            className="btn-hud flex h-13 w-full items-center justify-center gap-2 bg-primary font-display text-lg font-bold uppercase tracking-wider text-primary-fg shadow-glow"
          >
            <UserPlus className="size-5" />
            Coba Sekarang, Gratis
          </Link>
          <Link
            href="/login"
            className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-surface text-xs font-semibold text-text-muted transition-colors hover:border-primary/50 hover:text-text"
          >
            Udah punya akun? Masuk di sini
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </section>

      {/* Pratinjau Tampilan HUD */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <span className="h-4 w-1 rounded-full bg-primary" />
          <h2 className="font-display text-xl font-bold uppercase tracking-wider text-text">
            Intip Tampilannya
          </h2>
        </div>
        <LandingPreviewCarousel />
      </section>

      {/* Masalah -> Solusi */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-danger/30 bg-danger/5 p-4">
          <p className="font-display text-sm font-bold uppercase tracking-wider text-danger">
            Dulu pas mabar...
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-text-muted">
            Skor dicatat di Notes atau chat WA, besoknya udah ketimbun. Akhir bulan debat siapa
            paling jago tapi nggak ada bukti.
          </p>
        </div>
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
          <p className="font-display text-sm font-bold uppercase tracking-wider text-primary">
            Sekarang pake Klasemenku
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-text-muted">
            Kelar match langsung tap skor 3 detik dari HP. Klasemen, win streak, juara bulanan, dan
            kartu PNG langsung siap pamer.
          </p>
        </div>
      </section>

      {/* Semua Fitur */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <span className="h-4 w-1 rounded-full bg-primary" />
          <h2 className="font-display text-xl font-bold uppercase tracking-wider text-text">
            Fitur Lengkapnya
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="flex items-start gap-3.5 rounded-xl border border-border bg-surface p-4"
              >
                <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
                  <Icon className="size-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-base font-bold uppercase tracking-wide text-text">
                    {feat.title}
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-text-muted">{feat.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Cara Pakai 3 Langkah */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <span className="h-4 w-1 rounded-full bg-primary" />
          <h2 className="font-display text-xl font-bold uppercase tracking-wider text-text">
            Cara Pakainya Simpel
          </h2>
        </div>

        <div className="flex flex-col gap-2.5">
          {STEPS.map((step) => (
            <div
              key={step.num}
              className="flex items-start gap-3.5 rounded-xl border border-border bg-surface p-4"
            >
              <span className="font-display text-2xl font-bold leading-none text-primary">
                {step.num}
              </span>
              <div>
                <h3 className="font-display text-base font-bold uppercase tracking-wide text-text">
                  {step.title}
                </h3>
                <p className="mt-0.5 text-xs leading-relaxed text-text-muted">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <span className="h-4 w-1 rounded-full bg-primary" />
          <h2 className="font-display text-xl font-bold uppercase tracking-wider text-text">
            Tanya Jawab
          </h2>
        </div>

        <div className="flex flex-col gap-2.5">
          {FAQS.map((item) => (
            <div key={item.q} className="rounded-xl border border-border bg-surface p-4">
              <p className="text-sm font-semibold text-text">{item.q}</p>
              <p className="mt-1 text-xs leading-relaxed text-text-muted">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Penutup */}
      <section className="hud-card flex flex-col items-center gap-3 p-6 text-center">
        <Trophy className="size-10 text-warning" />
        <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-text">
          Siap Bikin Mabar Lo Makin Seru?
        </h2>
        <p className="max-w-xs text-xs text-text-muted">
          Bikin akun sekarang, catat turnamen malam minggu ini, dan buktiin siapa raja PES di
          tongkrongan lo.
        </p>
        <Link
          href="/register"
          className="btn-hud mt-1 flex h-13 w-full items-center justify-center gap-2 bg-primary font-display text-lg font-bold uppercase tracking-wider text-primary-fg shadow-glow"
        >
          Mulai Sekarang — Gratis
          <ArrowRight className="size-5" />
        </Link>
      </section>

      <footer className="border-t border-border pt-4 text-center text-[11px] text-text-muted">
        Klasemenku &bull; Dibuat buat tongkrongan mabar PES
      </footer>
    </main>
  );
}
