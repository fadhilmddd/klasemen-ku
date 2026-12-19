import { Suspense } from "react";
import { AppNav } from "@/components/AppNav";
import { PageSkeleton } from "@/components/LoadingSkeleton";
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
      <AppNav
        active="players"
        isAdmin={isAdmin}
        subtitle="Master pemain tongkrongan untuk rekap bulanan"
      />
      <PlayersManager initialPlayers={players} isAdmin={isAdmin} />
    </main>
  );
}

export default function PlayersPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PlayersContent />
    </Suspense>
  );
}
