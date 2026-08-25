"use client";

import { useEffect } from "react";
import { useMobilTilbake } from "@/components/MobilTilbakeContext";

// Usynlig markør — under-sider rendrer denne øverst for å fortelle den globale
// mobil-headeren hvor tilbakeknappen skal peke. Rot-sider rendrer den ikke i
// det hele tatt, så konteksten sin default (null) gir prikker-meny i stedet.
export function MobilTilbakeTil({ href }: { href: string }) {
  const { settHref } = useMobilTilbake();

  useEffect(() => {
    settHref(href);
    return () => settHref(null);
  }, [href, settHref]);

  return null;
}
