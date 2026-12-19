"use client";

import { useState } from "react";
import { BarChart3, Trophy, User } from "lucide-react";

const SLIDES = [
  {
    key: "klasemen",
    label: "Klasemen",
    caption: "Klasemen grup otomatis + input skor cepat langsung dari HP.",
    src: "/preview/klasemen.jpg",
    icon: Trophy,
  },
  {
    key: "rekap",
    label: "Rekap Bulan",
    caption: "Akumulasi bulanan lengkap: Pemain Terbaik, Top Skor, sampai Lumbung Gol.",
    src: "/preview/rekap.jpg",
    icon: BarChart3,
  },
  {
    key: "profil",
    label: "Profil & Form",
    caption: "Pantau form 5 match terakhir (W/D/L), win streak, dan histori tiap pemain.",
    src: "/preview/profil.jpg",
    icon: User,
  },
] as const;

export function LandingPreviewCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = SLIDES[activeIndex];

  return (
    <section className="flex flex-col gap-3">
      <div className="grid grid-cols-3 rounded-full border border-border bg-surface-2 p-1 text-xs font-bold uppercase tracking-wider">
        {SLIDES.map((slide, idx) => {
          const Icon = slide.icon;
          const isActive = idx === activeIndex;
          return (
            <button
              key={slide.key}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 transition-colors ${
                isActive
                  ? "bg-primary text-primary-fg shadow-glow"
                  : "text-text-muted hover:text-text"
              }`}
            >
              <Icon className="size-3.5" />
              <span>{slide.label}</span>
            </button>
          );
        })}
      </div>

      <div className="hud-card flex flex-col items-center gap-3 p-4">
        <div className="w-full max-w-[280px] overflow-hidden rounded-2xl border border-border bg-bg shadow-2xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={active.src}
            alt={`Pratinjau ${active.label} Klasemenku`}
            className="aspect-[9/16] w-full object-cover"
          />
        </div>
        <p className="text-center text-xs text-text-muted">{active.caption}</p>
      </div>
    </section>
  );
}
