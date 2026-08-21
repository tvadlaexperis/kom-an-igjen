const kortClass = "rounded-2xl bg-surface p-5";

export default function Loading() {
  return (
    <main
      className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-16 md:max-w-5xl"
      aria-busy="true"
      aria-label="Laster arrangørside"
    >
      <div className="flex flex-col gap-2">
        <div className="h-6 w-2/3 animate-pulse rounded-lg bg-foreground/10" />
        <div className="h-4 w-1/3 animate-pulse rounded-lg bg-foreground/10" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl bg-surface p-4">
            <div className="h-7 w-8 animate-pulse rounded-lg bg-foreground/10" />
            <div className="mt-2 h-4 w-16 animate-pulse rounded-lg bg-foreground/10" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          {["h-24", "h-40", "h-32"].map((h, i) => (
            <div key={i} className={kortClass}>
              <div className="h-5 w-40 animate-pulse rounded-lg bg-foreground/10" />
              <div className={`mt-4 ${h} animate-pulse rounded-xl bg-foreground/10`} />
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-6">
          {["h-28", "h-20"].map((h, i) => (
            <div key={i} className={kortClass}>
              <div className="h-5 w-32 animate-pulse rounded-lg bg-foreground/10" />
              <div className={`mt-4 ${h} animate-pulse rounded-xl bg-foreground/10`} />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
