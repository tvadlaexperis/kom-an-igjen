"use client";

import { useState } from "react";
import { HoverLabel } from "@/components/HoverLabel";
import { IconCheck, IconCopy } from "@/components/icons";

export function KopierLenkeKnapp({
  lenke,
  navn,
  farge = "text-primary",
}: {
  lenke: string;
  navn: string;
  /** Tailwind tekstfarge-klasse, matcher radens svar-status-tema (positiv/advarsel/negativ). */
  farge?: string;
}) {
  const [kopiert, setKopiert] = useState(false);

  const tittel = kopiert ? "Kopiert!" : `Kopier ${navn} sin personlige lenke`;

  return (
    <HoverLabel tekst={tittel} align="end">
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(lenke);
          setKopiert(true);
          setTimeout(() => setKopiert(false), 2000);
        }}
        aria-label={tittel}
        className={`glass-30 flex h-8 w-8 shrink-0 items-center justify-center rounded-full outline-none transition-colors hover:bg-primary-hover/15 hover:text-primary active:bg-primary-hover/25 focus-visible:outline-2 focus-visible:outline-primary ${kopiert ? "text-positiv" : farge}`}
      >
        {kopiert ? <IconCheck className="h-4 w-4" /> : <IconCopy className="h-4 w-4" />}
      </button>
    </HoverLabel>
  );
}
