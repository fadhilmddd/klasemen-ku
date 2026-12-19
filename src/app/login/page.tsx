import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const metadata = {
  title: "Login Admin",
};

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

async function LoginContent({ searchParams }: LoginPageProps) {
  const user = await getCurrentUser();
  if (user) {
    redirect("/");
  }

  const resolved = await searchParams;
  return (
    <main className="flex flex-1 flex-col justify-center gap-5 py-8">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-4" />
          Kembali ke Klasemen
        </Link>
        <span className="font-display text-lg font-bold uppercase tracking-wider text-primary">
          Klasemenku
        </span>
      </div>

      <LoginForm nextPath={resolved.next} />

      <p className="text-center text-xs text-text-muted">
        Penonton &amp; pemain tidak perlu login untuk melihat klasemen dan rekap bulanan.
      </p>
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
