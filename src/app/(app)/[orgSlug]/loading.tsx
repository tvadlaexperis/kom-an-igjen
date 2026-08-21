export default function Loading() {
  return (
    <main
      className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-16 md:max-w-5xl"
      aria-busy="true"
      aria-label="Laster oversikt"
    >
      <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <div className="h-6 w-40 animate-pulse rounded-lg bg-foreground/10" />
          <div className="h-4 w-28 animate-pulse rounded-lg bg-foreground/10" />
        </div>
        <div className="h-11 w-44 animate-pulse rounded-full bg-foreground/10" />
      </div>

      <div className="rounded-2xl bg-surface p-5">
        <div className="h-5 w-36 animate-pulse rounded-lg bg-foreground/10" />
        <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-background" />
          ))}
        </div>
      </div>
    </main>
  );
}
