import Link from "next/link";
import { LogIn, LogOut, ShieldCheck } from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/auth";

export async function AdminNavControls() {
  const user = await getCurrentUser();
  const isAdmin = Boolean(user);

  if (!isAdmin) {
    return (
      <Link
        href="/login"
        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-primary/50 bg-primary/15 px-3.5 font-display text-sm font-bold uppercase tracking-wider text-primary shadow-glow transition-colors hover:bg-primary hover:text-primary-fg"
      >
        <LogIn className="size-4" />
        <span>Login</span>
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
        <ShieldCheck className="size-3.5" />
        Admin
      </span>
      <form action={signOutAction}>
        <button
          type="submit"
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-text-muted transition-colors hover:border-danger/50 hover:text-danger"
        >
          <LogOut className="size-3.5" />
          <span>Keluar</span>
        </button>
      </form>
    </div>
  );
}
