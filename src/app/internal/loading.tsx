export default function Loading() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Laster oversikt">
      <div className="h-6 w-24 animate-pulse rounded-lg bg-foreground/10" />

      <section className="rounded-2xl bg-surface p-4">
        <div className="h-4 w-16 animate-pulse rounded-lg bg-foreground/10" />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div className="h-11 w-full animate-pulse rounded-xl bg-background" />
          <div className="h-11 w-full animate-pulse rounded-xl bg-background" />
        </div>
      </section>

      <section className="rounded-2xl bg-surface p-4">
        <div className="h-4 w-24 animate-pulse rounded-lg bg-foreground/10" />
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-11 w-full animate-pulse rounded-xl bg-background" />
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="h-32 w-full animate-pulse rounded-2xl bg-surface" />
        <div className="h-32 w-full animate-pulse rounded-2xl bg-surface" />
      </div>

      <section className="rounded-2xl bg-surface p-4">
        <div className="flex items-center justify-between">
          <div className="h-4 w-20 animate-pulse rounded-lg bg-foreground/10" />
          <div className="h-4 w-24 animate-pulse rounded-lg bg-foreground/10" />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-40 w-full animate-pulse rounded-xl bg-background" />
          ))}
        </div>
      </section>

      <section className="rounded-xl bg-surface p-4">
        <div className="flex items-center justify-between">
          <div className="h-4 w-28 animate-pulse rounded-lg bg-foreground/10" />
          <div className="h-4 w-24 animate-pulse rounded-lg bg-foreground/10" />
        </div>
        <div className="mt-2 flex flex-col gap-1.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-9 w-full animate-pulse rounded-lg bg-background" />
          ))}
        </div>
      </section>
    </div>
  );
}
