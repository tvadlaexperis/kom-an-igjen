"use client";

import { useEffect, useRef, useState } from "react";
import { HoverLabel } from "@/components/HoverLabel";
import { IconInfo } from "@/components/icons";

// Liten "i"-knapp som åpner en forklarende popover ved siden av et felt/label.
// Samme åpne/lukke-mønster (klikk-utenfor + Escape) som OrgVarselBjelle.
export function InfoKnapp({ tittel, children }: { tittel: string; children: React.ReactNode }) {
  const [apen, setApen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!apen) return;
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
      <HoverLabel tekst={tittel}>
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
      </HoverLabel>

      {apen && (
        <div
          role="dialog"
          aria-label={tittel}
          className="absolute left-0 top-full z-20 mt-2 w-64 rounded-2xl border border-border bg-surface p-3 text-sm text-foreground/70"
        >
          {children}
        </div>
      )}
    </div>
  );
}
