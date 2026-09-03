const kortClass = "rounded-2xl bg-surface p-5";

export default function Loading() {
  // Rendres som {children} inni det allerede eksisterende <main> fra
  // layout.tsx (som viser ekte tittel/tilbakeknapp momentant, siden layoutens
  // egen datahenting ikke dekkes av denne loading.tsx-boundaryen) — MÅ derfor
  // ikke deklarere sin egen <main>/max-w/padding, det ga tidligere en nøstet
  // dobbel ramme (smalere og lenger ned enn den ekte siden).
  return (
    <div aria-busy="true" aria-label="Laster arrangørside" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="h-5 w-48 animate-pulse rounded-lg bg-foreground/10" />
        <div className="flex items-center gap-2">
          <div className="h-8 w-28 animate-pulse rounded-full bg-foreground/10" />
          <div className="h-8 w-20 animate-pulse rounded-full bg-foreground/10" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          {["h-32", "h-48", "h-40"].map((h, i) => (
            <div key={i} className={kortClass}>
              <div className="h-5 w-40 animate-pulse rounded-lg bg-foreground/10" />
              <div className={`mt-4 ${h} animate-pulse rounded-xl bg-foreground/10`} />
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-6">
          {["h-32", "h-24"].map((h, i) => (
            <div key={i} className={kortClass}>
              <div className="h-5 w-32 animate-pulse rounded-lg bg-foreground/10" />
              <div className={`mt-4 ${h} animate-pulse rounded-xl bg-foreground/10`} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
