import { Suspense } from "react";
import { AppNav } from "@/components/AppNav";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { getCurrentUser } from "@/lib/auth";
import { getTournamentSummaries } from "@/lib/queries";
import { TournamentsListClient } from "./TournamentsListClient";

export const metadata = {
  title: "Daftar Turnamen",
};

async function TournamentsContent() {
  const [user, tournaments] = await Promise.all([getCurrentUser(), getTournamentSummaries()]);
  const isAdmin = Boolean(user);

  return (
    <main className="flex flex-1 flex-col gap-5">
      <AppNav
        active="tournaments"
        isAdmin={isAdmin}
        subtitle="Semua sesi turnamen PES format grup"
      />
      <TournamentsListClient tournaments={tournaments} isAdmin={isAdmin} />
    </main>
  );
}

export default function TournamentsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TournamentsContent />
    </Suspense>
  );
}
