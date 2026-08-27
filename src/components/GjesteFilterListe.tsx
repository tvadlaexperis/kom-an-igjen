"use client";

import { useState, type ReactNode } from "react";

type Gruppe = {
  id: string;
  label: string;
  antall: number;
  innhold: ReactNode;
};

// Segmentert pill-filter for gjestelisten på arrangørsiden — erstatter det gamle
// statKort-gridet + alltid-utvidede kolonnene, som ble uoversiktlige med mange gjester.
// Viser kun én gruppe om gangen, valgt via pill-raden.
export function GjesteFilterListe({ grupper }: { grupper: Gruppe[] }) {
  const [valgtId, setValgtId] = useState(grupper[0]?.id);
  const aktiv = grupper.find((g) => g.id === valgtId) ?? grupper[0];

  return (
    <div className="mt-3 flex flex-col gap-3">
      <div role="tablist" aria-label="Filtrer gjesteliste" className="flex flex-wrap gap-1.5">
        {grupper.map((g) => (
          <button
            key={g.id}
            type="button"
            role="tab"
            aria-selected={g.id === valgtId}
            onClick={() => setValgtId(g.id)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
              g.id === valgtId
                ? "bg-primary text-primary-foreground"
                : "bg-background text-foreground/70 hover:text-foreground"
            }`}
          >
            {g.label} ({g.antall})
          </button>
        ))}
      </div>
      {aktiv?.innhold}
    </div>
  );
}
