import { Suspense } from "react";
import { ContentSkeleton } from "@/components/LoadingSkeleton";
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
  const recap = await getMonthlyRecapData(month);

  return (
    <main className="flex flex-1 flex-col gap-5">
      <RecapClient data={recap} />
    </main>
  );
}

export default function RecapPage(props: RecapPageProps) {
  return (
    <Suspense fallback={<ContentSkeleton />}>
      <RecapContent {...props} />
    </Suspense>
  );
}
