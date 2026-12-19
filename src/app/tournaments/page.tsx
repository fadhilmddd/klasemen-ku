import { Suspense } from "react";
import { ContentSkeleton } from "@/components/LoadingSkeleton";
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
      <TournamentsListClient tournaments={tournaments} isAdmin={isAdmin} />
    </main>
  );
}

export default function TournamentsPage() {
  return (
    <Suspense fallback={<ContentSkeleton />}>
      <TournamentsContent />
    </Suspense>
  );
}
