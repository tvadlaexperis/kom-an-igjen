import type { ReactNode } from "react";

// Native `title`-tooltips har en OS/nettleser-styrt forsinkelse (bruker opplevde
// den som "5 sek") vi ikke kan korte ned. Denne erstatter den visuelle
// framvisningen med en CSS-drevet tooltip som dukker opp nesten momentant —
// `title`/`aria-label` beholdes uansett på selve elementet for skjermlesere og
// som fallback, jf. claude.md-beslutning 2026-09-01.
export function HoverLabel({
  tekst,
  children,
  className = "inline-flex",
}: {
  tekst: string;
  children: ReactNode;
  /** Display/layout-klasser for wrapper-spannet — bytt til f.eks. "flex w-full" for blokk-elementer. */
  className?: string;
}) {
  return (
    <span className={`group/hoverlabel relative ${className}`}>
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-lg bg-foreground px-2 py-1 text-xs font-medium text-background opacity-0 transition-opacity duration-75 group-hover/hoverlabel:opacity-100 group-focus-within/hoverlabel:opacity-100"
      >
        {tekst}
      </span>
    </span>
  );
}
