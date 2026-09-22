export default function Loading() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Laster profil">
      <div className="flex items-center gap-4 rounded-2xl bg-surface p-5">
        <div className="h-14 w-14 shrink-0 animate-pulse rounded-full bg-foreground/10" />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="h-5 w-32 animate-pulse rounded-lg bg-foreground/10" />
          <div className="h-4 w-44 animate-pulse rounded-lg bg-foreground/10" />
        </div>
      </div>

      <div className="rounded-2xl bg-surface p-4">
        <div className="flex items-center justify-between">
          <div className="h-4 w-32 animate-pulse rounded-lg bg-foreground/10" />
          <div className="h-4 w-24 animate-pulse rounded-lg bg-foreground/10" />
        </div>
        <div className="mt-3 flex flex-col gap-2">
          <div className="h-14 w-full animate-pulse rounded-xl bg-background" />
          <div className="h-14 w-full animate-pulse rounded-xl bg-background" />
        </div>
      </div>

      <div className="h-12 w-full animate-pulse rounded-full bg-surface" />
    </div>
  );
}
