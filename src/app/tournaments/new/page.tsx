import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { getCurrentUser } from "@/lib/auth";
import { getTodayDateString } from "@/lib/format";
import { getPlayers } from "@/lib/queries";
import { NewTournamentForm } from "./NewTournamentForm";

export const metadata = {
  title: "Buat Turnamen",
};

async function NewTournamentContent() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/tournaments/new");
  }

  const players = await getPlayers(false);
  return <NewTournamentForm initialPlayers={players} defaultDate={getTodayDateString()} />;
}

export default function NewTournamentPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewTournamentContent />
    </Suspense>
  );
}
