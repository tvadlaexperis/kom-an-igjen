"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { loggUtInternal } from "@/app/internal/actions";
import { IconClose, IconMenu } from "@/components/icons";
import { SettingsModal } from "@/components/SettingsModal";
import { fornavnFraEpost } from "@/lib/internalBruker";

const FANER = [
  { href: "/internal", navn: "Oversikt" },
  { href: "/internal/stack", navn: "Stack" },
  { href: "/internal/logger", navn: "Logger" },
  { href: "/internal/organisasjoner", navn: "Organisasjoner" },
  { href: "/internal/forbedringsforslag", navn: "Forbedringsforslag" },
  { href: "/internal/presse", navn: "Presse" },
  { href: "/", navn: "Tilbake til eVent" },
] as const;

function InnloggetPille({ epost }: { epost: string }) {
  return (
    <span
      title={epost}
      className="inline-flex items-center rounded-full bg-surface px-3 py-1.5 text-sm font-medium text-foreground/80"
    >
      {fornavnFraEpost(epost)}
    </span>
  );
}

function InternalWordmerke() {
  return (
    <Link
      href="/internal"
      className="flex items-baseline gap-1.5 rounded-md outline-none focus-visible:outline-2 focus-visible:outline-primary"
    >
      <span className="text-xl font-extrabold tracking-tight text-primary">eVent</span>
      <span className="text-sm font-medium text-foreground/50">Internal</span>
    </Link>
  );
}

function InternalMeny({ antallApneForslag, plassering }: { antallApneForslag: number; plassering: "left" | "right" }) {
  const pathname = usePathname();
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

  function erAktiv(href: string) {
    if (href === "/") return false;
    return href === "/internal" ? pathname === href : pathname.startsWith(href);
  }

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        onClick={() => setApen((v) => !v)}
        aria-expanded={apen}
        aria-controls="internal-navigasjon"
        aria-label={apen ? "Lukk meny" : "Åpne meny"}
        className="flex h-11 w-11 items-center justify-center text-foreground outline-none focus-visible:outline-2 focus-visible:outline-primary"
      >
        {apen ? <IconClose /> : <IconMenu />}
      </button>

      {apen && (
        <nav
          id="internal-navigasjon"
          aria-label="eVent Internal-seksjoner"
          className={`absolute top-13 flex w-56 flex-col gap-1 rounded-2xl bg-surface p-2 shadow-lg ${
            plassering === "right" ? "right-0 left-auto" : "left-0"
          }`}
        >
          {FANER.map((fane) => {
            const aktiv = erAktiv(fane.href);
            return (
              <Link
                key={fane.href}
                href={fane.href}
                onClick={() => setApen(false)}
                aria-current={aktiv ? "page" : undefined}
                className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium outline-none transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
                  aktiv ? "bg-primary/10 text-primary" : "text-foreground hover:bg-primary-hover/15"
                }`}
              >
                {fane.navn}
                {fane.navn === "Forbedringsforslag" && antallApneForslag > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-semibold text-primary-foreground">
                    {antallApneForslag}
                  </span>
                )}
              </Link>
            );
          })}
          <form action={loggUtInternal} className="mt-1 border-t border-background pt-1">
            <button
              type="submit"
              className="w-full rounded-xl px-4 py-3 text-left text-sm font-medium text-foreground outline-none transition-colors hover:bg-primary-hover/15 focus-visible:outline-2 focus-visible:outline-primary"
            >
              Logg ut
            </button>
          </form>
        </nav>
      )}
    </div>
  );
}

export function InternalHeader({
  antallApneForslag = 0,
  epost,
}: {
  antallApneForslag?: number;
  epost: string | null;
}) {
  return (
    <header className="print:hidden sticky top-0 z-40 bg-background">
      {/* Mobil: hamburger venstre, logo sentrert, identitet + innstillinger høyre */}
      <div className="mx-auto grid w-full max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-2.5 md:hidden">
        <InternalMeny antallApneForslag={antallApneForslag} plassering="left" />
        <InternalWordmerke />
        <div className="flex items-center justify-end gap-2">
          {epost && <InnloggetPille epost={epost} />}
          <SettingsModal />
        </div>
      </div>

      {/* Desktop: logo venstre, identitet + innstillinger + hamburger gruppert til høyre */}
      <div className="mx-auto hidden w-full max-w-6xl items-center justify-between gap-4 px-6 py-2.5 md:flex">
        <InternalWordmerke />
        <div className="flex items-center gap-2">
          {epost && <InnloggetPille epost={epost} />}
          <SettingsModal />
          <InternalMeny antallApneForslag={antallApneForslag} plassering="right" />
        </div>
      </div>
    </header>
  );
}
