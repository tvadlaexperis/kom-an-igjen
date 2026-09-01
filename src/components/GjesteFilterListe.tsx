"use client";

import { useState, type ReactNode } from "react";

type Farge = "positiv" | "advarsel" | "negativ" | "noytral";

type Gruppe = {
  id: string;
  label: string;
  antall: number;
  innhold: ReactNode;
  // Utelatt for "Alle" — den beholder det nøytrale primary-fylte valgt-mønsteret,
  // siden den ikke representerer en svar-status. Statusgruppene får hver sin
  // fargetint (hele pillen, ikke bare en liten prikk) slik at Kommer/Kommer
  // kanskje/Kommer ikke/Ikke svart er lette å skille fra hverandre i fartsfylt
  // scanning, se claude.md-beslutning 2026-09-01.
  farge?: Farge;
};

const FARGE_KLASSE: Record<Farge, string> = {
  positiv: "bg-positiv/10 text-positiv",
  advarsel: "bg-advarsel/10 text-advarsel",
  negativ: "bg-negativ/10 text-negativ",
  noytral: "bg-foreground/10 text-foreground/70",
};

// Valgt fane inverteres (heldekket farge + --background som tekstfarge, ikke
// hvit/sort direkte) i stedet for kun å bli fet/mindre gjennomsiktig — samme
// "mørk i lys modus, lys i mørk modus"-par som --positiv/--advarsel/--negativ
// allerede følger gjør at --background alltid blir riktig kontrastfarge oppå,
// uten en egen dedikert foreground-token. Se claude.md-beslutning 2026-09-01.
const FARGE_KLASSE_VALGT: Record<Farge, string> = {
  positiv: "bg-positiv text-background",
  advarsel: "bg-advarsel text-background",
  negativ: "bg-negativ text-background",
  noytral: "bg-foreground/70 text-background",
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
        {grupper.map((g) => {
          const valgt = g.id === valgtId;
          const fargeKlasse = g.farge
            ? valgt
              ? FARGE_KLASSE_VALGT[g.farge]
              : FARGE_KLASSE[g.farge]
            : valgt
              ? "bg-primary text-primary-foreground"
              : "bg-background text-foreground/70 hover:text-foreground";
          return (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={valgt}
              onClick={() => setValgtId(g.id)}
              className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${fargeKlasse}`}
            >
              {g.label} ({g.antall})
            </button>
          );
        })}
      </div>
      {aktiv?.innhold}
    </div>
  );
}
