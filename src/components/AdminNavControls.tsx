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
        title="Login Admin"
        aria-label="Login Admin"
        className="grid size-10 place-items-center rounded-xl border border-border bg-surface text-text-muted transition-colors hover:border-primary/50 hover:text-primary"
      >
        <LogIn className="size-4" />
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
          title="Logout Admin"
          aria-label="Logout Admin"
          className="grid size-10 place-items-center rounded-xl border border-border bg-surface text-text-muted transition-colors hover:border-danger/50 hover:text-danger"
        >
          <LogOut className="size-4" />
        </button>
      </form>
    </div>
  );
}
