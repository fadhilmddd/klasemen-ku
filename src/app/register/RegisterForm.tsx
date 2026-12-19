"use client";

import { useActionState } from "react";
import Link from "next/link";
import { UserPlus } from "lucide-react";
import { signUpAction, type AuthActionState } from "@/app/actions/auth";

const initialState: AuthActionState = {};

export function RegisterForm() {
  const [state, formAction, isPending] = useActionState(signUpAction, initialState);

  return (
    <form action={formAction} className="hud-card flex flex-col gap-4 p-5">
      <div className="flex items-center gap-2.5">
        <div className="grid size-10 place-items-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
          <UserPlus className="size-5" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-text">
            Daftar Akun
          </h1>
          <p className="text-xs text-text-muted">
            Buat akun privat untuk merekap turnamen PES tongkronganmu.
          </p>
        </div>
      </div>

      {state.error && (
        <div
          role="alert"
          className="rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-xs font-medium text-danger"
        >
          {state.error}
        </div>
      )}

      {state.success && (
        <div
          role="status"
          className="rounded-xl border border-success/40 bg-success/10 px-3.5 py-2.5 text-xs font-medium text-success"
        >
          {state.success}
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="email"
          className="text-xs font-semibold uppercase tracking-wider text-text-muted"
        >
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="kamu@email.com"
          className="h-12 rounded-xl border border-border bg-surface-2 px-3.5 text-sm text-text placeholder:text-text-muted/60 focus:border-primary focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="password"
          className="text-xs font-semibold uppercase tracking-wider text-text-muted"
        >
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
          placeholder="Minimal 6 karakter"
          className="h-12 rounded-xl border border-border bg-surface-2 px-3.5 text-sm text-text placeholder:text-text-muted/60 focus:border-primary focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="confirmPassword"
          className="text-xs font-semibold uppercase tracking-wider text-text-muted"
        >
          Konfirmasi Password
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
          placeholder="Ulangi password"
          className="h-12 rounded-xl border border-border bg-surface-2 px-3.5 text-sm text-text placeholder:text-text-muted/60 focus:border-primary focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="btn-hud mt-2 flex h-12 w-full items-center justify-center gap-2 bg-primary font-display text-lg font-bold uppercase tracking-wider text-primary-fg shadow-glow transition-opacity disabled:opacity-60"
      >
        <UserPlus className="size-5" />
        {isPending ? "Mendaftar..." : "Buat Akun"}
      </button>

      <p className="text-center text-xs text-text-muted">
        Sudah punya akun?{" "}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          Masuk di sini
        </Link>
      </p>
    </form>
  );
}
