import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Trophy } from "lucide-react";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { getCurrentUser } from "@/lib/auth";
import { RegisterForm } from "./RegisterForm";

export const metadata = {
  title: "Daftar Akun",
};

async function RegisterContent() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/dashboard");
  }

  return (
    <main className="flex flex-1 flex-col justify-center gap-5 py-8">
      <div className="flex flex-col items-center gap-1 text-center">
        <div className="flex items-center gap-2">
          <Trophy className="size-6 text-primary" />
          <span className="font-display text-3xl font-bold uppercase tracking-wider text-text">
            Klasemenku
          </span>
        </div>
        <p className="text-xs text-text-muted">
          Rekap turnamen PES tongkrongan · Privat per akun
        </p>
      </div>

      <RegisterForm />
    </main>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <RegisterContent />
    </Suspense>
  );
}
