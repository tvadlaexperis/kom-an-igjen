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
  align = "center",
}: {
  tekst: string;
  children: ReactNode;
  /** Display/layout-klasser for wrapper-spannet — bytt til f.eks. "flex w-full" for blokk-elementer. */
  className?: string;
  /** "end" ankrer tooltipen til høyre kant i stedet for å sentrere den — bruk nær en kant som klipper en sentrert tooltip. */
  align?: "center" | "end";
}) {
  return (
    <span className={`group/hoverlabel relative ${className}`}>
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none absolute bottom-full z-10 mb-1.5 whitespace-nowrap rounded-lg bg-foreground px-2 py-1 text-xs font-medium text-background opacity-0 transition-opacity duration-75 group-hover/hoverlabel:opacity-100 group-focus-within/hoverlabel:opacity-100 ${
          align === "end" ? "right-0" : "left-1/2 -translate-x-1/2"
        }`}
      >
        {tekst}
      </span>
    </span>
  );
}
