import { Suspense } from "react";
import { AppNav } from "@/components/AppNav";
import { PageSkeleton } from "@/components/LoadingSkeleton";
import { ShareButton } from "@/components/ShareButton";
import { getCurrentUser } from "@/lib/auth";
import { formatMonthId } from "@/lib/format";
import { getMonthlyRecapData } from "@/lib/queries";
import { RecapClient } from "./RecapClient";

export const metadata = {
  title: "Rekap Bulanan",
};

interface RecapPageProps {
  searchParams: Promise<{ month?: string }>;
}

async function RecapContent({ searchParams }: RecapPageProps) {
  const { month } = await searchParams;
  const [user, recap] = await Promise.all([getCurrentUser(), getMonthlyRecapData(month)]);

  return (
    <main className="flex flex-1 flex-col gap-5">
      <AppNav
        active="recap"
        isAdmin={Boolean(user)}
        subtitle={`Akumulasi performa bulan ${formatMonthId(recap.month)}`}
        rightSlot={<ShareButton path={`/recap?month=${recap.month}`} />}
      />
      <RecapClient data={recap} />
    </main>
  );
}

export default function RecapPage(props: RecapPageProps) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <RecapContent {...props} />
    </Suspense>
  );
}
