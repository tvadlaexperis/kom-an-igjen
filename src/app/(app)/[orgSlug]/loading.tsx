export default function Loading() {
  return (
    <main
      className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-16 md:max-w-5xl"
      aria-busy="true"
      aria-label="Laster oversikt"
    >
      <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <div className="h-7 w-48 animate-pulse rounded-lg bg-foreground/10" />
          <div className="h-5 w-28 animate-pulse rounded-lg bg-foreground/10" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-9 w-36 animate-pulse rounded-full bg-foreground/10" />
          <div className="h-9 w-40 animate-pulse rounded-full bg-foreground/10" />
        </div>
      </div>

      <div className="flex flex-col divide-y divide-border overflow-hidden rounded-2xl bg-surface">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 px-5 py-5">
            <div className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-foreground/10 md:h-11 md:w-11" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div className="h-4 w-2/5 animate-pulse rounded-lg bg-foreground/10" />
              <div className="h-3.5 w-3/5 animate-pulse rounded-lg bg-foreground/10" />
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
