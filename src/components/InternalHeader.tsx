"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IconClose, IconMenu } from "@/components/icons";
import { TemaVelger } from "@/components/TemaVelger";
import { initialerFraEpost } from "@/lib/internalBruker";

const FANER = [
  { href: "/internal", navn: "Oversikt" },
  { href: "/internal/stack", navn: "Stack" },
  { href: "/internal/logger", navn: "Logger" },
  { href: "/internal/organisasjoner", navn: "Organisasjoner" },
  { href: "/internal/personer", navn: "Personer" },
  { href: "/internal/forbedringsforslag", navn: "Forbedringsforslag" },
  { href: "/internal/om-oss", navn: "Presse" },
  { href: "/", navn: "Tilbake til Kom´an" },
] as const;

function InternalWordmerke({ invers = false }: { invers?: boolean }) {
  return (
    <Link
      href="/internal"
      className={`flex items-baseline gap-1.5 rounded-md outline-none focus-visible:outline-2 ${invers ? "focus-visible:outline-primary-foreground" : "focus-visible:outline-primary"}`}
    >
      <span
        className={`font-wordmark inline-flex items-baseline text-xl font-bold tracking-tight ${invers ? "text-primary-foreground" : "text-primary"}`}
      >
        Kom
        <span
          aria-hidden="true"
          className={`mx-[0.05em] inline-block h-[0.4em] w-[0.12em] translate-x-[0.11em] translate-y-[-0.44em] rotate-45 rounded-full ${invers ? "bg-primary-foreground" : "bg-primary"}`}
        />
        an
      </span>
      <span className={`text-sm font-medium ${invers ? "text-primary-foreground/70" : "text-foreground/50"}`}>
        Internal
      </span>
    </Link>
  );
}

function InternalMeny({
  antallApneForslag,
  plassering,
  invers = false,
}: {
  antallApneForslag: number;
  plassering: "left" | "right";
  invers?: boolean;
}) {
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
        className={`flex h-11 w-11 items-center justify-center rounded-full outline-none transition-colors focus-visible:outline-2 ${
          invers
            ? "text-primary-foreground hover:bg-primary-foreground/15 active:bg-primary-foreground/25 focus-visible:outline-primary-foreground"
            : "glass-30 text-foreground hover:bg-primary-hover/15 active:bg-primary-hover/25 focus-visible:outline-primary"
        }`}
      >
        {apen ? <IconClose /> : <IconMenu />}
      </button>

      {apen && (
        <nav
          id="internal-navigasjon"
          aria-label="Kom´an Internal-seksjoner"
          className={`absolute top-13 flex w-56 flex-col gap-1 rounded-2xl border border-border bg-surface p-2 ${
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
                  aktiv
                    ? "bg-primary/10 text-primary active:bg-primary/20"
                    : "text-foreground hover:bg-primary-hover/15 active:bg-primary-hover/25"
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
          <div className="mt-1 border-t border-background pt-2">
            <TemaVelger />
          </div>
        </nav>
      )}
    </div>
  );
}

function ProfilAvatar({ epost, invers = false }: { epost: string | null; invers?: boolean }) {
  return (
    <Link
      href="/internal/profil"
      aria-label="Profil"
      title="Profil"
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold outline-none transition-colors focus-visible:outline-2 ${
        invers
          ? "text-primary-foreground hover:bg-primary-foreground/15 active:bg-primary-foreground/25 focus-visible:outline-primary-foreground"
          : "glass-30 text-foreground hover:bg-primary-hover/15 focus-visible:outline-primary"
      }`}
    >
      {epost ? initialerFraEpost(epost) : "?"}
    </Link>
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
      {/* Mobil: hamburger venstre, logo sentrert, profil høyre. safe-area-inset-top
          samme mønster som (app)/layout.tsx sin mobilheader — uten denne blir headeren
          (og dermed hele siden, siden den er sticky top-0) dratt inn under statuslinjen/
          dynamic island i installert PWA (statusBarStyle: black-translucent i layout.tsx
          gjør at innhold går helt til kanten), og knapper blir utilgjengelige. */}
      <div className="mx-auto grid w-full max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 pb-2.5 pt-[calc(env(safe-area-inset-top)+0.625rem)] md:hidden">
        <InternalMeny antallApneForslag={antallApneForslag} plassering="left" />
        <InternalWordmerke />
        <div className="flex justify-end">
          <ProfilAvatar epost={epost} />
        </div>
      </div>

      {/* Desktop: logo venstre, profil+hamburger høyre. bg-primary på en full-bredde ytre rad
          (samme mønster som (app)/layout.tsx sin desktop-header) slik at fargen går helt
          til kanten på brede skjermer — mobil uendret. */}
      <div className="hidden bg-primary md:block">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-2.5">
          <InternalWordmerke invers />
          <div className="flex items-center gap-2">
            <ProfilAvatar epost={epost} invers />
            <InternalMeny antallApneForslag={antallApneForslag} plassering="right" invers />
          </div>
        </div>
      </div>
    </header>
  );
}
