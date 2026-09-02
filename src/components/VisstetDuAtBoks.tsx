"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { IconLightbulb, IconRefresh } from "@/components/icons";

type Tips = {
  /** Fortsettelsen av setningen "Visste du at ...", inkl. spørsmålstegn. */
  reste: string;
  lenke?: { href: string; tekst: string };
};

function lagTips(orgSlug: string): Tips[] {
  return [
    {
      reste:
        "Kom´an automatisk sender ut en velkomstmail dagen før arrangementet, med værmelding og praktisk info?",
    },
    {
      reste:
        "du kan sende ut én felles invitasjonslenke, selv til folk som ikke står i medlemslisten fra før? De skriver seg selv inn som gjest — du godkjenner dem etterpå, og da får de en bekreftelsesmail.",
    },
    {
      reste:
        "vi sjekker om e-posten matcher navnet og om domenet ser uvanlig ut når du legger inn mange medlemmer samtidig? Sånn fanger vi opp skrivefeil med en gang.",
    },
    {
      reste: "du kan skrive ut en plakat med QR-kode som medlemmene skanner for å sende inn aktivitetsforslag?",
      lenke: { href: `/${orgSlug}/qr`, tekst: "Trykk her og prøv nå" },
    },
    {
      reste: "gjestene dine kan legge arrangementet rett inn i kalenderen sin fra invitasjonssiden, med ett trykk?",
    },
    {
      reste:
        "du ikke trenger å fylle ut skjemaet manuelt? Bare skriv til Gjertrud i chatten hva slags arrangement du vil lage, så fylles det ut for deg.",
    },
    {
      reste:
        "Kom´an-teamet har sin egen interne utviklerside der vi overvåker tjenestestatus og logger i realtid, og har en egen oppgavetavle for bugs og forbedringsforslag?",
    },
    {
      reste:
        "gjestene kan melde seg som sjåfør med ledige seter — eller si at de trenger skyss? Praktisk for samkjøring til arrangementet.",
    },
    {
      reste:
        "du kan legge inn allergivarsler for hele arrangementet (f.eks. \"Skalldyr\"), synlig for alle gjester på invitasjonssiden?",
    },
    {
      reste: "hele appen har mørk modus, ett tastetrykk unna i hamburgermenyen?",
    },
  ];
}

/**
 * Fritstående "bli kjent med Koman"-boks. Starter på tips 0 server-rendret
 * (unngår hydreringsmismatch), bytter til et tilfeldig tips rett etter
 * mount slik at hver sideoppdatering viser noe nytt, og har en liten
 * ikon-only "vis neste tips"-knapp helt til høyre for å bla manuelt.
 */
export function VisstetDuAtBoks({ orgSlug, className = "" }: { orgSlug: string; className?: string }) {
  const tips = lagTips(orgSlug);
  const [indeks, setIndeks] = useState(0);
  const [spinner, setSpinner] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- bytter til et tilfeldig tips rett etter mount (SSR viser alltid tips 0 for å unngå hydreringsmismatch, siden Math.random() ikke kan kjøre under selve rendringen)
    setIndeks(Math.floor(Math.random() * tips.length));
  }, [tips.length]);

  function nesteTips() {
    setIndeks((i) => (i + 1) % tips.length);
    setSpinner(true);
    window.setTimeout(() => setSpinner(false), 500);
  }

  const valgt = tips[indeks];

  return (
    <section aria-label="Visste du at" className={`flex items-start gap-3 rounded-2xl bg-tips/10 p-5 ${className}`}>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-tips/15 text-tips">
        <IconLightbulb className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-foreground/80">
          <span className="font-medium text-tips">Visste du at</span> {valgt.reste}
        </p>
        {valgt.lenke && (
          <Link
            href={valgt.lenke.href}
            className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-tips underline-offset-4 hover:underline"
          >
            {valgt.lenke.tekst} →
          </Link>
        )}
      </div>
      <button
        type="button"
        onClick={nesteTips}
        title="Vis et nytt tips"
        aria-label="Vis et nytt tips"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-tips outline-none transition-colors hover:bg-tips/15 focus-visible:outline-2 focus-visible:outline-tips"
      >
        <IconRefresh className={`h-4 w-4 ${spinner ? "animate-spin" : ""}`} />
      </button>
    </section>
  );
}
