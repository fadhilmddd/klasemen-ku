export function PageSkeleton() {
  return (
    <div className="flex flex-1 flex-col gap-5 py-6">
      <div className="flex items-center justify-between">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-surface" />
        <div className="size-10 animate-pulse rounded-xl bg-surface" />
      </div>
      <div className="h-11 w-full animate-pulse rounded-full bg-surface-2" />
      <div className="h-64 w-full animate-pulse rounded-xl border border-border bg-surface" />
      <div className="h-24 w-full animate-pulse rounded-xl border border-border bg-surface" />
    </div>
  );
}

export function ContentSkeleton() {
  return (
    <div className="flex flex-1 flex-col gap-4 pb-10">
      <div className="h-56 w-full animate-pulse rounded-xl border border-border bg-surface" />
      <div className="h-24 w-full animate-pulse rounded-xl border border-border bg-surface" />
    </div>
  );
}
