"use client";

import { useState } from "react";
import { HoverLabel } from "@/components/HoverLabel";
import { IconInfo } from "@/components/icons";

export function InfoTooltip({ tekst, label }: { tekst: string; label: string }) {
  const [apen, setApen] = useState(false);

  return (
    <span className="relative inline-flex translate-y-px">
      <HoverLabel tekst={tekst}>
        <button
          type="button"
          onClick={() => setApen((v) => !v)}
          onBlur={() => setApen(false)}
          aria-label={label}
          aria-expanded={apen}
          className="rounded-full p-0.5 text-foreground/40 transition-colors hover:text-foreground focus-visible:text-foreground"
        >
          <IconInfo className="h-4 w-4" />
        </button>
      </HoverLabel>
      {apen && (
        <span
          role="tooltip"
          className="glass-30 absolute left-1/2 top-full z-10 mt-2 w-56 -translate-x-1/2 rounded-xl border border-border bg-surface p-3 text-xs leading-relaxed text-foreground/70"
        >
          {tekst}
        </span>
      )}
    </span>
  );
}
