"use client";

import { useState } from "react";

export function KopierTekstboks({
  label,
  tekst,
  info,
}: {
  label: string;
  tekst: string;
  info?: React.ReactNode;
}) {
  const [kopiert, setKopiert] = useState(false);

  async function kopier() {
    await navigator.clipboard.writeText(tekst);
    setKopiert(true);
    setTimeout(() => setKopiert(false), 2000);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <h3 className="text-sm font-medium text-foreground/80">{label}</h3>
          {info}
        </div>
        <button
          type="button"
          onClick={kopier}
          className="glass-30 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary transition-colors active:bg-primary/20"
        >
          {kopiert ? "Kopiert!" : "Kopier"}
        </button>
      </div>
      <p aria-live="polite" className="sr-only">
        {kopiert ? "Teksten er kopiert til utklippstavlen" : ""}
      </p>
      <pre className="whitespace-pre-wrap rounded-xl bg-background p-4 font-sans text-sm text-foreground/80">
        {tekst}
      </pre>
    </div>
  );
}
