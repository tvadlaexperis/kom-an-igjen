"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { loggUtOrganisasjon } from "@/app/(app)/[orgSlug]/actions";
import {
  IconCalendar,
  IconClose,
  IconDots,
  IconLightbulb,
  IconLogIn,
  IconLogOut,
  IconMenu,
  IconUser,
  IconUsers,
} from "@/components/icons";
import { TemaVelger } from "@/components/TemaVelger";
import { STANDARD_ORG_SLUG } from "@/lib/orgKonstant";

// Krever innlogging som arrangør (harOrgSesjon-gate på selve siden) —
// vises kun i menyen når brukeren faktisk er innlogget, se innloggetSomArrangor under.
const arrangorLenker = [
  { href: `/${STANDARD_ORG_SLUG}`, label: "Mine arrangementer", icon: IconCalendar },
  { href: `/${STANDARD_ORG_SLUG}/medlemmer`, label: "Medlemmer", icon: IconUsers },
  { href: `/${STANDARD_ORG_SLUG}/profil`, label: "Min profil", icon: IconUser },
];

export function NavMenu({
  innloggetSomArrangor = false,
  glass = false,
  invers = false,
}: {
  innloggetSomArrangor?: boolean;
  glass?: boolean;
  invers?: boolean;
}) {
  // Innlogget arrangør vil se innkomne forslag (oversikt/tavle), ikke skjemaet
  // for å melde inn et nytt forslag — gjester (uinnlogget) får skjemaet.
  const aktivitetsforslagLenke = {
    href: innloggetSomArrangor ? `/${STANDARD_ORG_SLUG}/forslag-oversikt` : `/${STANDARD_ORG_SLUG}/forslag`,
    label: "Aktivitetsforslag",
    icon: IconLightbulb,
  };
  const lenker = innloggetSomArrangor ? [...arrangorLenker, aktivitetsforslagLenke] : [aktivitetsforslagLenke];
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
        className={`flex items-center justify-center rounded-full outline-none transition-colors focus-visible:outline-2 ${
          invers
            ? "text-primary-foreground hover:bg-primary-foreground/15 active:bg-primary-foreground/25 focus-visible:outline-primary-foreground"
            : "text-foreground hover:bg-primary-hover/15 active:bg-primary-hover/25 focus-visible:outline-primary"
        } ${glass ? "glass-30 h-12 w-12" : "h-11 w-11"}`}
      >
        {apen ? (
          <IconClose className={glass ? "h-6 w-6" : "h-5 w-5"} />
        ) : (
          <>
            <IconDots className={`md:hidden ${glass ? "h-6 w-6" : "h-5 w-5"}`} />
            <IconMenu className="hidden h-5 w-5 md:block" />
          </>
        )}
      </button>

      {apen && (
        <nav
          id="hovednavigasjon"
          aria-label="Hovednavigasjon"
          className="absolute top-13 right-0 flex w-56 flex-col gap-1 rounded-2xl border border-border bg-surface p-2"
        >
          {lenker.map((lenke) => (
            <Link
              key={lenke.href}
              href={lenke.href}
              onClick={() => setApen(false)}
              className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-foreground outline-none transition-colors focus-visible:outline-2 focus-visible:outline-primary hover:bg-primary-hover/15 active:bg-primary-hover/25"
            >
              <lenke.icon className="h-4 w-4" />
              {lenke.label}
            </Link>
          ))}
          <div className="mt-1 flex flex-col gap-1 border-t border-foreground/10 pt-2">
            {innloggetSomArrangor ? (
              <form action={loggUtOrganisasjon.bind(null, STANDARD_ORG_SLUG)}>
                <button
                  type="submit"
                  className="flex w-full items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-foreground outline-none transition-colors hover:bg-primary-hover/15 active:bg-primary-hover/25 focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <IconLogOut className="h-4 w-4" />
                  Logg ut
                </button>
              </form>
            ) : (
              <Link
                href={`/${STANDARD_ORG_SLUG}`}
                onClick={() => setApen(false)}
                className="flex w-full items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-foreground outline-none transition-colors hover:bg-primary-hover/15 active:bg-primary-hover/25 focus-visible:outline-2 focus-visible:outline-primary"
              >
                <IconLogIn className="h-4 w-4" />
                Logg inn
              </Link>
            )}
            <TemaVelger />
          </div>
        </nav>
      )}
    </div>
  );
}
