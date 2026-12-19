import Link from "next/link";
import { LogIn, LogOut, ShieldCheck } from "lucide-react";
import { signOutAction } from "@/app/actions/auth";

export type NavTab = "home" | "tournaments" | "recap" | "players";

interface AppNavProps {
  active?: NavTab;
  isAdmin: boolean;
  subtitle?: string;
  rightSlot?: React.ReactNode;
}

const NAV_ITEMS: Array<{ key: NavTab; href: string; label: string }> = [
  { key: "home", href: "/", label: "Beranda" },
  { key: "tournaments", href: "/tournaments", label: "Turnamen" },
  { key: "recap", href: "/recap", label: "Rekap" },
  { key: "players", href: "/players", label: "Pemain" },
];

export function AppNav({ active, isAdmin, subtitle, rightSlot }: AppNavProps) {
  return (
    <header className="flex flex-col gap-4 pt-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="font-display text-3xl font-bold uppercase leading-none tracking-wide text-text transition-colors hover:text-primary"
            >
              Klasemenku
            </Link>
            {isAdmin && (
              <span className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-primary">
                <ShieldCheck className="size-3" />
                Admin
              </span>
            )}
          </div>
          {subtitle && <p className="mt-1 truncate text-xs text-text-muted">{subtitle}</p>}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {rightSlot}
          {isAdmin ? (
            <form action={signOutAction}>
              <button
                type="submit"
                title="Logout Admin"
                aria-label="Logout Admin"
                className="grid size-10 place-items-center rounded-xl border border-border bg-surface text-text-muted transition-colors hover:border-danger/50 hover:text-danger"
              >
                <LogOut className="size-4" />
              </button>
            </form>
          ) : (
            <Link
              href="/login"
              title="Login Admin"
              aria-label="Login Admin"
              className="grid size-10 place-items-center rounded-xl border border-border bg-surface text-text-muted transition-colors hover:border-primary/50 hover:text-primary"
            >
              <LogIn className="size-4" />
            </Link>
          )}
        </div>
      </div>

      <nav
        aria-label="Navigasi utama"
        className="grid grid-cols-4 rounded-full border border-border bg-surface-2 p-1 text-xs font-semibold uppercase tracking-wider"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = active === item.key;
          return (
            <Link
              key={item.key}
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
