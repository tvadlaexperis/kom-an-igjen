"use client";

import { useEffect, useRef, useState } from "react";
import { IconInfo } from "@/components/icons";

// Liten "i"-knapp som åpner en forklarende popover ved siden av et felt/label.
// Samme åpne/lukke-mønster (klikk-utenfor + Escape) som OrgVarselBjelle. Kun
// tap/klikk — bevisst INGEN separat hover-forhåndsvisning (HoverLabel) over
// knappen, siden det ga to overlappende avsløringslag ("hover viser tittelen,
// klikk viser en ANNEN boks med selve teksten under") — forvirrende, og
// hover-laget var uansett usynlig på touch. Bruker flagget dette eksplisitt
// 2026-09-07 på OrgLoggInn-kortet.
// Popover-bredden (w-64 under) i px, brukt til å regne ut om den vil renne
// utenfor høyre skjermkant.
const POPOVER_BREDDE_PX = 256;
const SKJERMMARG_PX = 16;

export function InfoKnapp({ tittel, children }: { tittel: string; children: React.ReactNode }) {
  const [apen, setApen] = useState(false);
  const [venstreForskyvningPx, setVenstreForskyvningPx] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!apen) return;
    // Knappen kan stå hvor som helst på siden (ved siden av en overskrift,
    // inni et kort langt nede) — popoveren er 256px, nesten like bred som
    // selve en telefon-viewport, så en enkel venstre/høyre-kant-flip er ikke
    // nok (uansett hvilken kant den ankres til vil den kunne renne utenfor
    // den ANDRE kanten fra et knapp-punkt midt på skjermen). Regner i stedet
    // ut en eksakt px-forskyvning som klemmer popoverens venstrekant til å
    // ligge innenfor [SKJERMMARG_PX, viewportbredde - SKJERMMARG_PX - bredde].
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const viewportBredde = window.innerWidth;
      const maksVenstreKant = Math.max(viewportBredde - SKJERMMARG_PX - POPOVER_BREDDE_PX, SKJERMMARG_PX);
      const klemtVenstreKant = Math.min(Math.max(rect.left, SKJERMMARG_PX), maksVenstreKant);
      setVenstreForskyvningPx(klemtVenstreKant - rect.left);
    }
    function onPointerDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setApen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setApen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [apen]);

  return (
    <div ref={containerRef} className="relative inline-flex">
      <button
        type="button"
        onClick={() => setApen((v) => !v)}
        aria-label={tittel}
        aria-expanded={apen}
        aria-haspopup="dialog"
        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-foreground/40 outline-none transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
      >
        <IconInfo className="h-4 w-4" />
      </button>

      {apen && (
        <div
          role="dialog"
          aria-label={tittel}
          style={{ left: `${venstreForskyvningPx}px` }}
          className="absolute top-full z-20 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-surface p-3 text-sm text-foreground/70"
        >
          {children}
        </div>
      )}
    </div>
  );
}
