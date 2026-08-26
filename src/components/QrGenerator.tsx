"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { QRCode } from "react-qrcode-logo";
import type { QRRenderOptions } from "react-qrcode-logo";
import { ExperisLogo } from "@/components/ExperisLogo";
import { IconDownload, IconPrint } from "@/components/icons";

// QR-koden selv er alltid sort/hvit — best skann-pålitelighet, og enklest ("bare kjør
// sort qr-kode", bruker). Appens egen aksentfarge brukes i stedet der den allerede
// brukes andre steder på siden (knapper, "Koman"-lockup) — ingen egen fargepalett
// for selve QR-koden.
const QR_SORT = "#1d1d1f";

// CSS "mm" er alltid forankret til 96px/tomme, uansett skjerm — så dette forholdstallet
// er en konstant, ikke noe som må måles i DOM-en.
const A4_BREDDE_PX = (210 * 96) / 25.4;

const ANTALL_VALG = [1, 2, 4] as const;
type Antall = (typeof ANTALL_VALG)[number];

type Props = { standardUrl: string; orgNavn: string };

export function QrGenerator({ standardUrl, orgNavn }: Props) {
  const [url, setUrl] = useState(standardUrl);
  const [tittel, setTittel] = useState("Aktivitetsforslag");
  const [beskrivelse, setBeskrivelse] = useState(
    "Har du en idé til noe vi bør finne på sammen? Skann koden og send den inn.",
  );
  const [antall, setAntall] = useState<Antall>(2);

  const qrRef = useRef<QRCode>(null);
  const rammeRef = useRef<HTMLDivElement>(null);
  const [skala, setSkala] = useState(0.5);

  const verdi = url.trim() || standardUrl;

  const qrProps = useMemo<QRRenderOptions>(
    () => ({
      value: verdi,
      fgColor: QR_SORT,
      bgColor: "#ffffff",
      qrStyle: "squares",
      eyeRadius: 8,
      ecLevel: "M",
      quietZone: 10,
    }),
    [verdi],
  );

  // Skalerer hele A4-flaten ned slik at forhåndsvisningen viser hele arket i den
  // telefon-brede kolonnen appen ellers bruker, i stedet for å beskjæres/kreve
  // horisontal scrolling ("uten at det er innsomet", bruker).
  useEffect(() => {
    const el = rammeRef.current;
    if (!el) return;
    const oppdater = () => setSkala(el.clientWidth / A4_BREDDE_PX);
    oppdater();
    const observer = new ResizeObserver(oppdater);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  function lastNed() {
    qrRef.current?.download("png", "koman-qr-kode");
  }

  function skrivUt() {
    window.print();
  }

  return (
    <div className="flex flex-col gap-6">
      <style>{`
        @page { size: A4; margin: 0; }
        @media print {
          .qr-a4-ramme { aspect-ratio: auto !important; overflow: visible !important; width: auto !important; }
          .qr-a4-flate { position: static !important; transform: none !important; }
        }
      `}</style>

      <section className="print:hidden flex flex-col gap-5 rounded-2xl bg-surface p-5">
        <div className="flex flex-col gap-2">
          <label htmlFor="qr-url" className="text-sm font-medium text-foreground/80">
            Lenke koden skal peke til
          </label>
          <input
            id="qr-url"
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="w-full rounded-xl bg-background px-4 py-3 text-sm text-foreground"
          />
        </div>

        <div className="flex justify-center py-2">
          <QRCode ref={qrRef} {...qrProps} size={200} />
        </div>

        <button
          type="button"
          onClick={lastNed}
          className="glass-primary inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80"
        >
          <IconDownload className="h-4 w-4" />
          Last ned QR-kode (PNG)
        </button>
      </section>

      <section className="print:hidden flex flex-col gap-4 rounded-2xl bg-surface p-5">
        <h2 className="text-base font-semibold">Plakat for oppheng</h2>
        <p className="text-sm text-foreground/60">
          Fylles inn under, gjentas {antall} {antall === 1 ? "gang" : "ganger"} på A4-arket
          nederst{antall > 1 ? " — klipp langs de stiplede linjene og heng opp hvert eksemplar" : ""}.
        </p>
        <div className="flex flex-col gap-2">
          <label htmlFor="plakat-tittel" className="text-sm font-medium text-foreground/80">
            Overskrift
          </label>
          <input
            id="plakat-tittel"
            value={tittel}
            onChange={(e) => setTittel(e.target.value)}
            className="w-full rounded-xl bg-background px-4 py-3 text-sm text-foreground"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="plakat-beskrivelse" className="text-sm font-medium text-foreground/80">
            Beskrivelse
          </label>
          <textarea
            id="plakat-beskrivelse"
            value={beskrivelse}
            onChange={(e) => setBeskrivelse(e.target.value)}
            rows={3}
            className="w-full resize-none rounded-xl bg-background px-4 py-3 text-sm text-foreground"
          />
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-foreground/80">Antall per ark</span>
          <div className="flex gap-2">
            {ANTALL_VALG.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setAntall(n)}
                aria-pressed={antall === n}
                className={`flex-1 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                  antall === n
                    ? "bg-primary text-primary-foreground active:opacity-80"
                    : "bg-background text-foreground hover:bg-primary-hover/15 active:bg-primary-hover/25"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <p className="print:hidden text-sm text-foreground/60">Forhåndsvisning av A4-arket:</p>
        <div
          ref={rammeRef}
          className="qr-a4-ramme relative w-full overflow-hidden rounded-2xl bg-surface print:rounded-none print:bg-white"
          style={{ aspectRatio: "210 / 297" }}
        >
          <div
            className="qr-a4-flate absolute top-0 left-0 origin-top-left"
            style={{ width: "210mm", height: "297mm", transform: `scale(${skala})` }}
          >
            <ArkInnhold antall={antall} tittel={tittel} beskrivelse={beskrivelse} qrProps={qrProps} orgNavn={orgNavn} />
          </div>
        </div>
        <button
          type="button"
          onClick={skrivUt}
          className="glass-primary print:hidden inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80"
        >
          <IconPrint className="h-4 w-4" />
          Skriv ut / last ned som PDF
        </button>
      </section>
    </div>
  );
}

type ArkProps = { antall: Antall; tittel: string; beskrivelse: string; qrProps: QRRenderOptions; orgNavn: string };

function ArkInnhold({ antall, tittel, beskrivelse, qrProps, orgNavn }: ArkProps) {
  if (antall === 1) {
    return (
      <div className="h-[297mm] w-[210mm]">
        <PosterHalvdel storrelse="full" tittel={tittel} beskrivelse={beskrivelse} qrProps={qrProps} orgNavn={orgNavn} />
      </div>
    );
  }

  if (antall === 2) {
    return (
      <div className="relative flex h-[297mm] w-[210mm] flex-col">
        <PosterHalvdel
          storrelse="halv"
          tittel={tittel}
          beskrivelse={beskrivelse}
          qrProps={qrProps}
          orgNavn={orgNavn}
          randKlasse="border-b border-dashed border-black/20"
        />
        <PosterHalvdel storrelse="halv" tittel={tittel} beskrivelse={beskrivelse} qrProps={qrProps} orgNavn={orgNavn} />
        <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-[10px] tracking-wide text-black/40 uppercase">
          <span className="bg-white px-2">Klipp her</span>
        </span>
      </div>
    );
  }

  return (
    <div className="grid h-[297mm] w-[210mm] grid-cols-2 grid-rows-2">
      <PosterHalvdel
        storrelse="kvart"
        tittel={tittel}
        beskrivelse={beskrivelse}
        qrProps={qrProps}
        orgNavn={orgNavn}
        randKlasse="border-r border-b border-dashed border-black/20"
      />
      <PosterHalvdel
        storrelse="kvart"
        tittel={tittel}
        beskrivelse={beskrivelse}
        qrProps={qrProps}
        orgNavn={orgNavn}
        randKlasse="border-b border-dashed border-black/20"
      />
      <PosterHalvdel
        storrelse="kvart"
        tittel={tittel}
        beskrivelse={beskrivelse}
        qrProps={qrProps}
        orgNavn={orgNavn}
        randKlasse="border-r border-dashed border-black/20"
      />
      <PosterHalvdel storrelse="kvart" tittel={tittel} beskrivelse={beskrivelse} qrProps={qrProps} orgNavn={orgNavn} />
    </div>
  );
}

const STORRELSER = {
  full: { qrSize: 320, tittelKlasse: "text-4xl", teksKlasse: "text-sm", padding: "px-[24mm] py-[26mm]", gap: "gap-7" },
  halv: { qrSize: 260, tittelKlasse: "text-3xl", teksKlasse: "text-sm", padding: "px-[16mm] py-[10mm]", gap: "gap-5" },
  kvart: { qrSize: 150, tittelKlasse: "text-xl", teksKlasse: "text-xs", padding: "px-[8mm] py-[8mm]", gap: "gap-3" },
} as const;

function PosterHalvdel({
  storrelse,
  tittel,
  beskrivelse,
  qrProps,
  orgNavn,
  randKlasse = "",
}: {
  storrelse: keyof typeof STORRELSER;
  tittel: string;
  beskrivelse: string;
  qrProps: QRRenderOptions;
  orgNavn: string;
  randKlasse?: string;
}) {
  const { qrSize, tittelKlasse, teksKlasse, padding, gap } = STORRELSER[storrelse];

  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center bg-white text-center text-black ${padding} ${gap} ${randKlasse}`}
    >
      <div className="flex items-center gap-2 text-primary">
        <span className="font-wordmark inline-flex items-baseline text-sm font-bold tracking-tight">
          Kom
          <span
            aria-hidden="true"
            className="mx-[0.05em] inline-block h-[0.4em] w-[0.12em] translate-x-[0.11em] translate-y-[-0.44em] rotate-45 rounded-full bg-primary"
          />
          an
        </span>
        <span className="text-black/25" aria-hidden="true">
          |
        </span>
        <ExperisLogo className="h-4 w-auto" />
      </div>
      <h2 className={`${tittelKlasse} font-semibold tracking-tight text-balance`}>{tittel}</h2>
      {beskrivelse && <p className={`max-w-sm ${teksKlasse} text-black/60 text-balance`}>{beskrivelse}</p>}
      <QRCode {...qrProps} size={qrSize} />
      <p className="text-xs text-black/40">{orgNavn}</p>
    </div>
  );
}
