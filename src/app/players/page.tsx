import { Suspense } from "react";
import { ContentSkeleton } from "@/components/LoadingSkeleton";
import { getCurrentUser } from "@/lib/auth";
import { getPlayers } from "@/lib/queries";
import { PlayersManager } from "./PlayersManager";

export const metadata = {
  title: "Daftar Pemain",
};

async function PlayersContent() {
  const [user, players] = await Promise.all([getCurrentUser(), getPlayers(true)]);
  const isAdmin = Boolean(user);

  return (
    <main className="flex flex-1 flex-col gap-5">
      <PlayersManager initialPlayers={players} isAdmin={isAdmin} />
    </main>
  );
}

export default function PlayersPage() {
  return (
    <Suspense fallback={<ContentSkeleton />}>
      <PlayersContent />
    </Suspense>
  );
}
