import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Trophy } from "lucide-react";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const metadata = {
  title: "Masuk",
};

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

async function LoginContent({ searchParams }: LoginPageProps) {
  const user = await getCurrentUser();
  if (user) {
    redirect("/dashboard");
  }

  const resolved = await searchParams;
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

      <LoginForm nextPath={resolved.next} />
    </main>
  );
}

export default function LoginPage(props: LoginPageProps) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <LoginContent {...props} />
    </Suspense>
  );
}
