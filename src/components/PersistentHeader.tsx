"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const MAIN_ROUTES: Array<{ href: string; label: string; subtitle: string }> = [
  { href: "/dashboard", label: "Beranda", subtitle: "Rekap turnamen PES rumahan · Format Grup" },
  { href: "/tournaments", label: "Turnamen", subtitle: "Semua sesi turnamen PES format grup" },
  { href: "/recap", label: "Rekap", subtitle: "Akumulasi performa & statistik bulanan" },
  { href: "/players", label: "Pemain", subtitle: "Master pemain tongkrongan lintas turnamen" },
];

export function PersistentHeader({ authSlot }: { authSlot: React.ReactNode }) {
  const pathname = usePathname();
  const current = MAIN_ROUTES.find((route) => route.href === pathname);

  if (!current) {
    return null;
  }

  return (
    <header className="flex flex-col gap-4 pb-5 pt-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="font-display text-3xl font-bold uppercase leading-none tracking-wide text-text transition-colors hover:text-primary"
            >
              Klasemenku
            </Link>
            {process.env.NEXT_PUBLIC_APP_ENV === "dev" && (
              <span className="rounded-md border border-warning/50 bg-warning/15 px-1.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-warning">
                DEV
              </span>
            )}
          </div>
          <p className="mt-1 truncate text-xs text-text-muted">{current.subtitle}</p>
        </div>

        <div className="flex shrink-0 items-center gap-2">{authSlot}</div>
      </div>

      <nav
        aria-label="Navigasi utama"
        className="grid grid-cols-4 rounded-full border border-border bg-surface-2 p-1 text-xs font-semibold uppercase tracking-wider"
      >
        {MAIN_ROUTES.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-full py-2 text-center transition-colors ${
                isActive
                  ? "bg-primary font-bold text-primary-fg shadow-glow"
                  : "text-text-muted hover:text-text"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
