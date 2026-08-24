"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { IconClose, IconMenu } from "@/components/icons";
import { TemaVelger } from "@/components/TemaVelger";
import { STANDARD_ORG_SLUG } from "@/lib/orgKonstant";

// Krever innlogging som arrangør (harOrgSesjon-gate på selve siden) —
// vises kun i menyen når brukeren faktisk er innlogget, se innloggetSomArrangor under.
const arrangorLenker = [
  { href: `/${STANDARD_ORG_SLUG}`, label: "Mine arrangementer" },
  { href: `/${STANDARD_ORG_SLUG}/medlemmer`, label: "Medlemmer" },
];

export function NavMenu({ innloggetSomArrangor = false }: { innloggetSomArrangor?: boolean }) {
  // Innlogget arrangør vil se innkomne forslag (oversikt/tavle), ikke skjemaet
  // for å melde inn et nytt forslag — gjester (uinnlogget) får skjemaet.
  const offentligeLenker = [
    { href: "/", label: "Forside" },
    {
      href: innloggetSomArrangor ? `/${STANDARD_ORG_SLUG}/forslag-oversikt` : `/${STANDARD_ORG_SLUG}/forslag`,
      label: "Aktivitetsforslag",
    },
    { href: `/${STANDARD_ORG_SLUG}/qr`, label: "QR-kode" },
  ];
  const lenker = innloggetSomArrangor ? [offentligeLenker[0], ...arrangorLenker, ...offentligeLenker.slice(1)] : offentligeLenker;
  const [apen, setApen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!apen) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setApen(false);
    }
    function onClickOutside(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setApen(false);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, [apen]);

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        onClick={() => setApen((v) => !v)}
        aria-expanded={apen}
        aria-controls="hovednavigasjon"
        aria-label={apen ? "Lukk meny" : "Åpne meny"}
        className="flex h-11 w-11 items-center justify-center rounded-full text-foreground outline-none transition-colors hover:bg-primary-hover/15 active:bg-primary-hover/25 focus-visible:outline-2 focus-visible:outline-primary"
      >
        {apen ? <IconClose /> : <IconMenu />}
      </button>

      {apen && (
        <nav
          id="hovednavigasjon"
          aria-label="Hovednavigasjon"
          className="absolute top-13 left-0 flex w-48 flex-col gap-1 rounded-2xl bg-surface p-2 shadow-lg md:right-0 md:left-auto"
        >
          {lenker.map((lenke) => (
            <Link
              key={lenke.href}
              href={lenke.href}
              onClick={() => setApen(false)}
              className="rounded-xl px-4 py-3 text-sm font-medium text-foreground outline-none transition-colors focus-visible:outline-2 focus-visible:outline-primary hover:bg-primary-hover/15 active:bg-primary-hover/25"
            >
              {lenke.label}
            </Link>
          ))}
          <div className="mt-1 border-t border-foreground/10 pt-2">
            <TemaVelger />
          </div>
        </nav>
      )}
    </div>
  );
}
