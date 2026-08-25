"use client";

import { createContext, useContext, useMemo, useState } from "react";

type MobilTilbakeContextType = {
  href: string | null;
  settHref: (href: string | null) => void;
};

const MobilTilbakeContext = createContext<MobilTilbakeContextType | null>(null);

export function MobilTilbakeProvider({ children }: { children: React.ReactNode }) {
  const [href, settHref] = useState<string | null>(null);
  const verdi = useMemo(() => ({ href, settHref }), [href]);
  return <MobilTilbakeContext.Provider value={verdi}>{children}</MobilTilbakeContext.Provider>;
}

export function useMobilTilbake() {
  const ctx = useContext(MobilTilbakeContext);
  if (!ctx) throw new Error("useMobilTilbake må brukes inni MobilTilbakeProvider");
  return ctx;
}
