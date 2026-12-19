import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { getCurrentUser } from "@/lib/auth";
import { getPlayers, getTournamentDetail } from "@/lib/queries";
import { TournamentDetailClient } from "./TournamentDetailClient";

export const metadata = {
  title: "Detail Turnamen",
};

interface TournamentDetailPageProps {
  params: Promise<{ id: string }>;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function TournamentDetailContent({ params }: TournamentDetailPageProps) {
  const { id } = await params;
  if (!UUID_REGEX.test(id)) {
    notFound();
  }

  const [user, detail, activePlayers] = await Promise.all([
    getCurrentUser(),
    getTournamentDetail(id),
    getPlayers(false),
  ]);

  if (!detail) {
    notFound();
  }

  return (
    <TournamentDetailClient
      tournament={detail.tournament}
      players={detail.players}
      allActivePlayers={activePlayers}
      matches={detail.matches}
      standings={detail.standings}
      isAdmin={Boolean(user)}
    />
  );
}

export default function TournamentDetailPage(props: TournamentDetailPageProps) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TournamentDetailContent {...props} />
    </Suspense>
  );
}
