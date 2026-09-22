export default function Loading() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-10" aria-busy="true" aria-label="Laster arrangement">
      <div className="flex flex-col gap-2">
        <div className="h-7 w-3/4 animate-pulse rounded-lg bg-foreground/10" />
        <div className="h-5 w-1/2 animate-pulse rounded-lg bg-foreground/10" />
        <div className="h-5 w-2/5 animate-pulse rounded-lg bg-foreground/10" />
        <div className="mt-1 h-8 w-40 animate-pulse rounded-full bg-foreground/10" />
      </div>
      <div className="h-40 animate-pulse rounded-2xl bg-foreground/10 md:h-56" />
      <div className="h-32 animate-pulse rounded-2xl bg-foreground/10" />
    </main>
  );
}
