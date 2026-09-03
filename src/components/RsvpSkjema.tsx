"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  useActionState,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { hentGjesteInfo, sendSvar, type SendSvarState } from "@/app/(app)/i/[kortkode]/actions";
import { AnmeldelseCta } from "@/components/AnmeldelseCta";
import { IconCalendar, IconCheck, IconChevronLeft, IconMapPin, IconPencil } from "@/components/icons";
import { Loader } from "@/components/Loader";
import { PersonvernPopup } from "@/components/PersonvernPopup";
import { SubmitButton } from "@/components/SubmitButton";
import type { KjoringStatus, SvarStatus } from "@/db/schema";
import { forkortAdresse } from "@/lib/adresseFormat";
import { OSLO_TIDSSONE } from "@/lib/tidssone";

type Person = { id: string; navn: string };
type Delarrangement = {
  id: string;
  navn: string;
  tidspunkt: Date;
  sluttTidspunkt: Date | null;
  stedNavn: string | null;
  matservering: boolean;
  matType: string | null;
};
type Sporsmal = { id: string; tekst: string };

type Steg =
  | { type: "person" }
  | { type: "overordnet" }
  | { type: "kjoring" }
  | { type: "delarrangement"; del: Delarrangement }
  | { type: "sporsmal"; sporsmal: Sporsmal }
  | { type: "oppsummering" };

type PersonValg = { type: "eksisterende"; id: string; navn: string } | { type: "ny"; navn: string };

const inputClass = "w-full rounded-xl bg-background px-4 py-3 text-base text-foreground placeholder:text-foreground/40";
const cardClass = "rounded-2xl bg-surface p-6";

const svarEtikett: Record<SvarStatus, string> = { ja: "Ja, jeg kommer", nei: "Nei, kan ikke", kanskje: "Kanskje" };
const kjoringEtikett: Record<KjoringStatus, string> = {
  kjorer_ikke: "Nei, jeg kjører ikke",
  kjorer_uten_plass: "Ja, men har ikke plass til noen",
  kjorer_med_plass: "Ja, har plass til noen",
  trenger_skyss: "Jeg trenger skyss",
};
const initialState: SendSvarState = {};
const tidFormat = new Intl.DateTimeFormat("nb-NO", {
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: OSLO_TIDSSONE,
});

export function RsvpSkjema({
  kortkode,
  arrangementTittel,
  personer,
  deler,
  sporsmal,
  sporOmKjoring,
  forhandsvalgtPerson = null,
  harKart,
  stedNavn,
}: {
  kortkode: string;
  arrangementTittel: string;
  personer: Person[];
  deler: Delarrangement[];
  sporsmal: Sporsmal[];
  sporOmKjoring: boolean;
  forhandsvalgtPerson?: Person | null;
  harKart: boolean;
  stedNavn: string;
}) {
  const [state, formAction] = useActionState(sendSvar.bind(null, kortkode), initialState);
  const [stegIndeks, setStegIndeks] = useState(0);
  const [retning, setRetning] = useState(1);
  const [sokTekst, setSokTekst] = useState("");
  const [henterInfo, startHenting] = useTransition();

  const [personValg, setPersonValg] = useState<PersonValg | null>(null);
  // Har vi avklart om den forhåndsvalgte gjesten (via personlig lenke) allerede har
  // svart før? Starter usjekket kun når det faktisk er noen å sjekke — ellers venter
  // vi unødvendig på en useEffect som aldri kommer til å kjøre.
  const [alleredeSvartSjekket, setAlleredeSvartSjekket] = useState(!forhandsvalgtPerson);
  const [visBekreftelseAlleredeSvart, setVisBekreftelseAlleredeSvart] = useState(false);
  const [nyttNavnFelt, setNyttNavnFelt] = useState("");
  const [overordnetValg, setOverordnetValg] = useState<SvarStatus | null>(null);
  const [kjoringValg, setKjoringValg] = useState<KjoringStatus | null>(null);
  const [kjoringPlasser, setKjoringPlasser] = useState<number | null>(null);
  const [svarValg, setSvarValg] = useState<Record<string, SvarStatus>>({});
  const [sporsmalSvar, setSporsmalSvar] = useState<Record<string, boolean>>({});
  const [allergiListe, setAllergiListe] = useState<string[]>([]);
  const [allergiFelt, setAllergiFelt] = useState("");
  const [allergiSamtykke, setAllergiSamtykke] = useState(false);
  const [epost, setEpost] = useState("");
  const [telefon, setTelefon] = useState("");
  const [kommentar, setKommentar] = useState("");
  const [endreKontakt, setEndreKontakt] = useState(false);

  const redusertBevegelse = useReducedMotion();
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const pendingAllergiSubmitRef = useRef(false);
  const overskriftRef = useRef<HTMLHeadingElement>(null);
  const sokInputRef = useRef<HTMLInputElement>(null);
  const forslagRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Når personen allerede er kjent (forhåndsvalgt via lenke) hopper vi over
  // "Hvem er du?"-steget helt — det skal da heller ikke telle med i "Steg X av
  // Y", ellers ser det ut som et steg mangler/telles feil for disse gjestene.
  const steg: Steg[] = useMemo(
    () => [
      ...(forhandsvalgtPerson ? [] : [{ type: "person" as const }]),
      { type: "overordnet" },
      ...(sporOmKjoring && overordnetValg !== "nei" ? [{ type: "kjoring" as const }] : []),
      ...(overordnetValg === "nei" ? [] : deler.map((del) => ({ type: "delarrangement" as const, del }))),
      ...(overordnetValg === "nei" ? [] : sporsmal.map((sp) => ({ type: "sporsmal" as const, sporsmal: sp }))),
      { type: "oppsummering" },
    ],
    [deler, sporsmal, overordnetValg, sporOmKjoring, forhandsvalgtPerson],
  );
  const overordnetStegIndeks = forhandsvalgtPerson ? 0 : 1;

  const aktivtSteg = steg[stegIndeks];
  const antallSteg = steg.length;

  const erForsteRender = useRef(true);
  useEffect(() => {
    // Hopper over fokus ved første last — å fokusere overskriften idet siden
    // åpnes får nettleseren til å auto-scrolle rett til RSVP-kortet, uansett
    // hvor på siden det ligger. Ved faktiske stegbytter skal fokus flyttes
    // (skjermlesere), men da har brukeren allerede scrollet dit selv.
    if (erForsteRender.current) {
      erForsteRender.current = false;
      return;
    }
    overskriftRef.current?.focus();
  }, [stegIndeks]);

  const forhandsvalgKjort = useRef(false);
  useEffect(() => {
    if (forhandsvalgtPerson && !forhandsvalgKjort.current) {
      forhandsvalgKjort.current = true;
      velgEksisterendePerson(forhandsvalgtPerson, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forhandsvalgtPerson]);

  function gaVidere() {
    setRetning(1);
    setStegIndeks((i) => Math.min(i + 1, steg.length - 1));
  }
  function gaTilbake() {
    setRetning(-1);
    setStegIndeks((i) => Math.max(i - 1, 0));
  }
  function gaTilSteg(indeks: number) {
    if (indeks < 0) return;
    setRetning(-1);
    setStegIndeks(indeks);
  }

  function velgEksisterendePerson(p: Person, gaTilNeste = true) {
    setPersonValg({ type: "eksisterende", id: p.id, navn: p.navn });
    startHenting(async () => {
      const info = await hentGjesteInfo(kortkode, p.id);
      if (info) {
        setEpost(info.epost ?? "");
        setTelefon(info.telefon ?? "");
        setAllergiListe(info.allergier);
        setAllergiSamtykke(info.allergier.length > 0);
        setKommentar(info.kommentar ?? "");
        setOverordnetValg(info.overordnetStatus);
        setKjoringValg(info.kjoring);
        setKjoringPlasser(info.kjoringPlasser);
        const forrigeSvar: Record<string, SvarStatus> = {};
        for (const s of info.svar) forrigeSvar[s.delarrangementId] = s.status;
        setSvarValg(forrigeSvar);
        const forrigeSporsmalSvar: Record<string, boolean> = {};
        for (const s of info.sporsmalSvar) forrigeSporsmalSvar[s.sporsmalId] = s.svar;
        setSporsmalSvar(forrigeSporsmalSvar);
      }
      setAlleredeSvartSjekket(true);

      // Har gjesten allerede svart på arrangementet før (typisk: åpner samme
      // personlige lenke på nytt, eller laster siden på nytt) — vis en tydelig
      // bekreftelse i stedet for å stille rett inn i spørsmålene igjen, som om
      // svaret aldri ble registrert.
      if (info?.overordnetStatus) {
        setVisBekreftelseAlleredeSvart(true);
        return;
      }

      // Ved forhåndsvalgt person finnes det ikke noe "person"-steg å gå videre
      // FRA (se steg-listen over) — brukeren skal starte rett på steg 0.
      if (gaTilNeste) gaVidere();
    });
  }

  function velgNyPerson() {
    if (!nyttNavnFelt.trim()) return;
    setPersonValg({ type: "ny", navn: nyttNavnFelt.trim() });
    gaVidere();
  }

  function svarPaDelarrangement(delId: string, status: SvarStatus) {
    setSvarValg((v) => ({ ...v, [delId]: status }));
    gaVidere();
  }

  function svarPaSporsmal(sporsmalId: string, svar: boolean) {
    setSporsmalSvar((v) => ({ ...v, [sporsmalId]: svar }));
    gaVidere();
  }

  function svarOverordnet(status: SvarStatus) {
    setOverordnetValg(status);
    setRetning(1);
    setStegIndeks(overordnetStegIndeks + 1);
  }

  function velgKjoring(status: KjoringStatus) {
    setKjoringValg(status);
    if (status !== "kjorer_med_plass") {
      setKjoringPlasser(null);
      gaVidere();
    }
  }

  function velgKjoringPlasser(antall: number) {
    setKjoringPlasser(antall);
    gaVidere();
  }

  // Roving tastaturnavigasjon for knappe-grupper (ja/nei/kanskje, kjøring, osv.) —
  // native <button>-er er allerede Tab-navigerbare, men piltaster gjør det raskere
  // å hoppe mellom svaralternativene uten å måtte Tab forbi hvert enkelt.
  function handleGruppeKeydown(e: KeyboardEvent<HTMLButtonElement>) {
    if (!["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft"].includes(e.key)) return;
    const gruppe = e.currentTarget.closest<HTMLElement>("[data-btngruppe]");
    if (!gruppe) return;
    const knapper = Array.from(gruppe.querySelectorAll<HTMLButtonElement>("button"));
    const idx = knapper.indexOf(e.currentTarget);
    if (idx === -1) return;
    e.preventDefault();
    const retning = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
    const nesteIdx = (idx + retning + knapper.length) % knapper.length;
    knapper[nesteIdx]?.focus();
  }

  function handleForslagKeydown(e: KeyboardEvent<HTMLButtonElement>, idx: number) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      forslagRefs.current[idx + 1]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (idx === 0) {
        sokInputRef.current?.focus();
      } else {
        forslagRefs.current[idx - 1]?.focus();
      }
    }
  }

  function leggTilAllergi() {
    const verdi = allergiFelt.trim();
    if (!verdi) return;
    setAllergiListe((liste) => (liste.includes(verdi) ? liste : [...liste, verdi]));
    setAllergiFelt("");
  }
  function fjernAllergi(verdi: string) {
    setAllergiListe((liste) => liste.filter((a) => a !== verdi));
  }

  // Sender inn skjemaet på nytt så snart en allergi commitet av handleSubmit under
  // (fordi feltet ikke var tomt ved "Send svar") har rukket å bli med i allergiListe
  // sitt render — de skjulte inputene for allergiListe finnes først i DOM-en da.
  useEffect(() => {
    if (pendingAllergiSubmitRef.current) {
      pendingAllergiSubmitRef.current = false;
      formRef.current?.requestSubmit();
    }
  }, [allergiListe]);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    if (allergiFelt.trim()) {
      e.preventDefault();
      pendingAllergiSubmitRef.current = true;
      leggTilAllergi();
    }
  }

  const sokTrimmet = sokTekst.trim();
  const visForslag = sokTrimmet.length >= 2;
  const filtrertePersoner = visForslag
    ? personer.filter((p) => p.navn.toLowerCase().includes(sokTrimmet.toLowerCase()))
    : [];

  const variants = {
    enter: (dir: number) => (redusertBevegelse ? { opacity: 0 } : { x: dir > 0 ? 32 : -32, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (dir: number) => (redusertBevegelse ? { opacity: 0 } : { x: dir > 0 ? -32 : 32, opacity: 0 }),
  };

  if (state.success) {
    return (
      <div className={`${cardClass} flex flex-col items-center gap-3 text-center`}>
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <IconCheck className="h-7 w-7" />
        </div>
        <h2 ref={overskriftRef} tabIndex={-1} className="text-lg font-semibold tracking-tight outline-none">
          Takk for svaret!
        </h2>
        {state.verified ? (
          <p className="text-sm text-foreground/60">Svaret ditt er registrert.</p>
        ) : (
          <p className="text-sm text-foreground/60">
            Du står ikke på gjestelisten ennå — arrangøren godkjenner deg snart, så er svaret ditt synlig i
            oversikten.
          </p>
        )}
        {overordnetValg !== "nei" && (
          <div className="mt-2 flex w-full flex-col gap-2">
            <a
              href={`/i/${kortkode}/kalender`}
              className="glass-30 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary/10 text-sm font-medium text-primary transition-colors hover:bg-primary-hover/15 active:bg-primary-hover/25"
            >
              <IconCalendar className="h-4 w-4" />
              Legg til i kalenderen
            </a>
            {harKart ? (
              <a
                href="#kart"
                className="glass-30 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary/10 text-sm font-medium text-primary transition-colors hover:bg-primary-hover/15 active:bg-primary-hover/25"
              >
                <IconMapPin className="h-4 w-4" />
                Sjekk kartet
              </a>
            ) : (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(stedNavn)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-30 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary/10 text-sm font-medium text-primary transition-colors hover:bg-primary-hover/15 active:bg-primary-hover/25"
              >
                <IconMapPin className="h-4 w-4" />
                Sjekk kartet
              </a>
            )}
          </div>
        )}
        <div className="mt-2 w-full rounded-xl bg-primary/10 px-4 py-3">
          <AnmeldelseCta />
        </div>
      </div>
    );
  }

  if (forhandsvalgtPerson && !alleredeSvartSjekket) {
    return (
      <div className={`${cardClass} flex items-center justify-center py-10`}>
        <Loader label="Henter info" />
      </div>
    );
  }

  if (visBekreftelseAlleredeSvart && overordnetValg) {
    return (
      <div className={`${cardClass} flex flex-col items-center gap-3 text-center`}>
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <IconCheck className="h-7 w-7" />
        </div>
        <h2 tabIndex={-1} className="text-lg font-semibold tracking-tight outline-none">
          Vi har registrert svaret ditt
        </h2>
        <p className="text-sm text-foreground/60">
          Du har svart <span className="font-medium text-foreground">{svarEtikett[overordnetValg]}</span> på
          invitasjonen til {arrangementTittel}.
        </p>
        <button
          type="button"
          onClick={() => {
            setVisBekreftelseAlleredeSvart(false);
            gaTilSteg(overordnetStegIndeks);
          }}
          className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80"
        >
          <IconPencil className="h-4 w-4" />
          Endre svaret
        </button>
      </div>
    );
  }

  return (
    <form ref={formRef} action={formAction} onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className={`${cardClass} relative overflow-hidden`}>
        <div className="mb-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            {stegIndeks > 0 ? (
              <button
                type="button"
                onClick={gaTilbake}
                className="flex items-center gap-1 rounded-full bg-background py-1.5 pl-1.5 pr-3 text-sm font-medium text-foreground/80 transition-colors hover:bg-primary-hover/15 active:bg-primary-hover/25"
              >
                <IconChevronLeft className="h-4 w-4" />
                Tilbake
              </button>
            ) : (
              <span />
            )}
            <span aria-hidden="true" className="text-sm font-medium text-foreground/50">
              Steg {stegIndeks + 1} av {antallSteg}
            </span>
          </div>
          <div aria-live="polite" className="sr-only">
            Steg {stegIndeks + 1} av {antallSteg}
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-background">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
              style={{ width: `${((stegIndeks + 1) / antallSteg) * 100}%` }}
            />
          </div>

          <PersonvernPopup />
        </div>

        <AnimatePresence mode="wait" custom={retning} initial={false}>
          <motion.div
            key={stegIndeks}
            custom={retning}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: redusertBevegelse ? 0 : 0.22, ease: "easeOut" }}
          >
            {aktivtSteg.type === "person" && (
              <div className="flex flex-col gap-4">
                <h2 ref={overskriftRef} tabIndex={-1} className="text-lg font-semibold tracking-tight outline-none">
                  Hvem er du?
                </h2>
                <input
                  ref={sokInputRef}
                  type="text"
                  value={sokTekst}
                  onChange={(e) => setSokTekst(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown" && filtrertePersoner.length > 0) {
                      e.preventDefault();
                      forslagRefs.current[0]?.focus();
                    }
                  }}
                  placeholder="Skriv navnet ditt…"
                  aria-label="Skriv navnet ditt"
                  autoComplete="off"
                  className={inputClass}
                />

                {henterInfo ? (
                  <div className="flex items-center justify-center py-6">
                    <Loader label="Henter info" />
                  </div>
                ) : (
                  visForslag && (
                    <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto">
                      {filtrertePersoner.map((p, i) => (
                        <li key={p.id}>
                          <button
                            ref={(el) => {
                              forslagRefs.current[i] = el;
                            }}
                            type="button"
                            onClick={() => velgEksisterendePerson(p)}
                            onKeyDown={(e) => handleForslagKeydown(e, i)}
                            className="flex w-full items-center justify-between rounded-xl bg-background px-4 py-3 text-left font-medium text-foreground transition-colors hover:bg-primary-hover/15 active:bg-primary-hover/25"
                          >
                            {p.navn}
                          </button>
                        </li>
                      ))}
                      {filtrertePersoner.length === 0 && (
                        <p className="px-1 text-sm text-foreground/50">Ingen treff — meld deg på under.</p>
                      )}
                    </ul>
                  )
                )}

                <div className="flex flex-col gap-2 border-t border-border pt-4">
                  <label htmlFor={`${formId}-nytt-navn`} className="text-sm font-medium text-foreground/80">
                    Står du ikke på listen?
                  </label>
                  <div className="flex gap-2">
                    <input
                      id={`${formId}-nytt-navn`}
                      type="text"
                      autoComplete="name"
                      value={nyttNavnFelt}
                      onChange={(e) => setNyttNavnFelt(e.target.value)}
                      placeholder="Fullt navn"
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={velgNyPerson}
                      disabled={!nyttNavnFelt.trim()}
                      className="shrink-0 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80 disabled:opacity-40"
                    >
                      Meld på
                    </button>
                  </div>
                  <p className="text-xs text-foreground/50">
                    Du blir lagt til gjestelisten når arrangøren har godkjent deg.
                  </p>
                </div>
              </div>
            )}

            {aktivtSteg.type === "overordnet" && (
              <div className="flex flex-col gap-4">
                <h2 ref={overskriftRef} tabIndex={-1} className="text-lg font-semibold tracking-tight outline-none">
                  Kommer du til {arrangementTittel}?
                </h2>
                <div data-btngruppe className="flex flex-col gap-2">
                  {(["ja", "kanskje", "nei"] as SvarStatus[]).map((status) => {
                    const valgt = overordnetValg === status;
                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() => svarOverordnet(status)}
                        onKeyDown={handleGruppeKeydown}
                        aria-pressed={valgt}
                        className={`flex h-14 w-full items-center justify-center rounded-xl text-base font-medium transition-colors ${
                          valgt
                            ? "bg-primary text-primary-foreground hover:bg-primary-hover active:opacity-80"
                            : "glass-30 bg-background text-foreground hover:bg-primary-hover/15 active:bg-primary-hover/25"
                        }`}
                      >
                        {svarEtikett[status]}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {aktivtSteg.type === "kjoring" && (
              <div className="flex flex-col gap-4">
                <h2 ref={overskriftRef} tabIndex={-1} className="text-lg font-semibold tracking-tight outline-none">
                  Kjører du?
                </h2>
                <div data-btngruppe className="flex flex-col gap-2">
                  {(Object.keys(kjoringEtikett) as KjoringStatus[]).map((status) => {
                    const valgt = kjoringValg === status;
                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() => velgKjoring(status)}
                        onKeyDown={handleGruppeKeydown}
                        aria-pressed={valgt}
                        className={`flex h-14 w-full items-center justify-center rounded-xl text-base font-medium transition-colors ${
                          valgt
                            ? "bg-primary text-primary-foreground hover:bg-primary-hover active:opacity-80"
                            : "glass-30 bg-background text-foreground hover:bg-primary-hover/15 active:bg-primary-hover/25"
                        }`}
                      >
                        {kjoringEtikett[status]}
                      </button>
                    );
                  })}
                </div>
                {kjoringValg === "kjorer_med_plass" && (
                  <div className="flex flex-col gap-2">
                    <p className="text-sm font-medium text-foreground/80">Hvor mange kan du ta med?</p>
                    <div data-btngruppe className="flex flex-wrap gap-2">
                      {[1, 2, 3, 4, 5].map((antall) => (
                        <button
                          key={antall}
                          type="button"
                          onClick={() => velgKjoringPlasser(antall)}
                          onKeyDown={handleGruppeKeydown}
                          aria-pressed={kjoringPlasser === antall}
                          className={`flex h-11 w-11 items-center justify-center rounded-full text-base font-medium transition-colors ${
                            kjoringPlasser === antall
                              ? "bg-primary text-primary-foreground hover:bg-primary-hover active:opacity-80"
                              : "glass-30 bg-background text-foreground hover:bg-primary-hover/15 active:bg-primary-hover/25"
                          }`}
                        >
                          {antall === 5 ? "5+" : antall}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {aktivtSteg.type === "delarrangement" && (
              <div className="flex flex-col gap-4">
                <div>
                  <h2
                    ref={overskriftRef}
                    tabIndex={-1}
                    className="text-lg font-semibold tracking-tight outline-none"
                  >
                    Kommer du på {aktivtSteg.del.navn}?
                  </h2>
                  <p className="mt-1 text-sm text-foreground/60">
                    {tidFormat.format(aktivtSteg.del.tidspunkt)}
                    {aktivtSteg.del.stedNavn ? ` · ${forkortAdresse(aktivtSteg.del.stedNavn)}` : ""}
                  </p>
                  {aktivtSteg.del.matservering && (
                    <p className="mt-1 text-sm text-foreground/60">
                      Det blir servert mat{aktivtSteg.del.matType ? `: ${aktivtSteg.del.matType}` : ""}
                    </p>
                  )}
                </div>
                <div data-btngruppe className="flex flex-col gap-2">
                  {(["ja", "kanskje", "nei"] as SvarStatus[]).map((status) => {
                    const valgt = svarValg[aktivtSteg.del.id] === status;
                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() => svarPaDelarrangement(aktivtSteg.del.id, status)}
                        onKeyDown={handleGruppeKeydown}
                        aria-pressed={valgt}
                        className={`flex h-14 w-full items-center justify-center rounded-xl text-base font-medium transition-colors ${
                          valgt
                            ? "bg-primary text-primary-foreground hover:bg-primary-hover active:opacity-80"
                            : "glass-30 bg-background text-foreground hover:bg-primary-hover/15 active:bg-primary-hover/25"
                        }`}
                      >
                        {svarEtikett[status]}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {aktivtSteg.type === "sporsmal" && (
              <div className="flex flex-col gap-4">
                <h2 ref={overskriftRef} tabIndex={-1} className="text-lg font-semibold tracking-tight outline-none">
                  {aktivtSteg.sporsmal.tekst}
                </h2>
                <div data-btngruppe className="flex flex-col gap-2">
                  {([true, false] as const).map((svarVerdi) => {
                    const valgt = sporsmalSvar[aktivtSteg.sporsmal.id] === svarVerdi;
                    return (
                      <button
                        key={String(svarVerdi)}
                        type="button"
                        onClick={() => svarPaSporsmal(aktivtSteg.sporsmal.id, svarVerdi)}
                        onKeyDown={handleGruppeKeydown}
                        aria-pressed={valgt}
                        className={`flex h-14 w-full items-center justify-center rounded-xl text-base font-medium transition-colors ${
                          valgt
                            ? "bg-primary text-primary-foreground hover:bg-primary-hover active:opacity-80"
                            : "glass-30 bg-background text-foreground hover:bg-primary-hover/15 active:bg-primary-hover/25"
                        }`}
                      >
                        {svarVerdi ? "Ja" : "Nei"}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {aktivtSteg.type === "oppsummering" && (
              <div className="flex flex-col gap-4">
                <h2 ref={overskriftRef} tabIndex={-1} className="text-lg font-semibold tracking-tight outline-none">
                  Stemmer dette?
                </h2>
                <div className="flex flex-col gap-3 text-sm">
                  <div className="flex flex-col gap-0.5 rounded-xl bg-background p-3">
                    <span className="text-foreground/50">Navn</span>
                    <span className="font-medium">{personValg?.navn}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => gaTilSteg(overordnetStegIndeks)}
                    className="flex items-center justify-between gap-3 rounded-xl bg-background p-3 text-left transition-colors hover:bg-primary/5"
                  >
                    <span>Kommer du?</span>
                    <span className="flex items-center gap-2 font-medium">
                      {overordnetValg ? svarEtikett[overordnetValg] : "Ikke svart"}
                      <IconPencil className="h-3.5 w-3.5 shrink-0 text-foreground/30" />
                    </span>
                  </button>
                  {sporOmKjoring && overordnetValg !== "nei" && (
                    <button
                      type="button"
                      onClick={() => gaTilSteg(steg.findIndex((s) => s.type === "kjoring"))}
                      className="flex items-center justify-between gap-3 rounded-xl bg-background p-3 text-left transition-colors hover:bg-primary/5"
                    >
                      <span>Kjøring</span>
                      <span className="flex items-center gap-2 font-medium">
                        {kjoringValg
                          ? kjoringValg === "kjorer_med_plass"
                            ? `${kjoringEtikett[kjoringValg]} (${kjoringPlasser ?? "?"})`
                            : kjoringEtikett[kjoringValg]
                          : "Ikke svart"}
                        <IconPencil className="h-3.5 w-3.5 shrink-0 text-foreground/30" />
                      </span>
                    </button>
                  )}
                  {overordnetValg !== "nei" &&
                    deler.map((del) => (
                      <button
                        key={del.id}
                        type="button"
                        onClick={() =>
                          gaTilSteg(steg.findIndex((s) => s.type === "delarrangement" && s.del.id === del.id))
                        }
                        className="flex items-center justify-between gap-3 rounded-xl bg-background p-3 text-left transition-colors hover:bg-primary/5"
                      >
                        <span>{del.navn}</span>
                        <span className="flex items-center gap-2 font-medium">
                          {svarValg[del.id] ? svarEtikett[svarValg[del.id]] : "Ikke svart"}
                          <IconPencil className="h-3.5 w-3.5 shrink-0 text-foreground/30" />
                        </span>
                      </button>
                    ))}
                  {overordnetValg !== "nei" &&
                    sporsmal.map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() =>
                          gaTilSteg(steg.findIndex((s) => s.type === "sporsmal" && s.sporsmal.id === sp.id))
                        }
                        className="flex items-center justify-between gap-3 rounded-xl bg-background p-3 text-left transition-colors hover:bg-primary/5"
                      >
                        <span>{sp.tekst}</span>
                        <span className="flex items-center gap-2 font-medium">
                          {sp.id in sporsmalSvar ? (sporsmalSvar[sp.id] ? "Ja" : "Nei") : "Ikke svart"}
                          <IconPencil className="h-3.5 w-3.5 shrink-0 text-foreground/30" />
                        </span>
                      </button>
                    ))}
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-medium text-foreground/80">Kontaktinfo</h3>
                    {epost && !endreKontakt && (
                      <button
                        type="button"
                        onClick={() => setEndreKontakt(true)}
                        className="shrink-0 text-sm font-medium text-primary"
                      >
                        Endre
                      </button>
                    )}
                  </div>
                  {epost && !endreKontakt ? (
                    <div className="flex flex-col gap-0.5 rounded-xl bg-background p-3 text-sm">
                      <span className="text-foreground/50">E-post</span>
                      <span className="font-medium">{epost}</span>
                      {telefon && <span className="text-foreground/70">{telefon}</span>}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {!epost && (
                        <p className="text-sm text-foreground/60">
                          Vi mangler e-posten din — legg den til så arrangøren kan nå deg.
                        </p>
                      )}
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor={`${formId}-epost`} className="text-sm font-medium text-foreground/80">
                          E-post
                        </label>
                        <input
                          id={`${formId}-epost`}
                          type="email"
                          autoComplete="email"
                          value={epost}
                          onChange={(e) => setEpost(e.target.value)}
                          placeholder="deg@epost.no"
                          className={inputClass}
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor={`${formId}-telefon`} className="text-sm font-medium text-foreground/80">
                          Telefon (valgfritt)
                        </label>
                        <input
                          id={`${formId}-telefon`}
                          type="tel"
                          autoComplete="tel"
                          value={telefon}
                          onChange={(e) => setTelefon(e.target.value)}
                          placeholder="Valgfritt"
                          className={inputClass}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <h3 className="text-sm font-medium text-foreground/80">Allergier</h3>
                  <div className="flex gap-2">
                    <label htmlFor={`${formId}-allergi`} className="sr-only">
                      Legg til allergi
                    </label>
                    <input
                      id={`${formId}-allergi`}
                      type="text"
                      value={allergiFelt}
                      onChange={(e) => setAllergiFelt(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          leggTilAllergi();
                        }
                      }}
                      placeholder="F.eks. nøtter, gluten…"
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={leggTilAllergi}
                      disabled={!allergiFelt.trim()}
                      className="glass-30 shrink-0 rounded-xl bg-primary/10 px-4 text-sm font-medium text-primary transition-colors active:bg-primary/20 disabled:opacity-40"
                    >
                      Legg til
                    </button>
                  </div>
                  {allergiListe.length > 0 && (
                    <>
                      <ul className="flex flex-wrap gap-2">
                        {allergiListe.map((a) => (
                          <li key={a}>
                            <button
                              type="button"
                              onClick={() => fjernAllergi(a)}
                              aria-label={`Fjern ${a}`}
                              className="glass-30 flex items-center gap-1.5 rounded-full bg-background px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-primary-hover/15 active:bg-primary-hover/25"
                            >
                              {a}
                              <span aria-hidden="true" className="text-foreground/40">
                                ×
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                      <label className="flex items-start gap-2.5 text-sm text-foreground/70">
                        <input
                          type="checkbox"
                          checked={allergiSamtykke}
                          onChange={(e) => setAllergiSamtykke(e.target.checked)}
                          className="mt-0.5 h-5 w-5 shrink-0 rounded-md accent-primary"
                        />
                        Jeg samtykker til at allergiene lagres og deles med arrangøren.
                      </label>
                    </>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <h3 className="text-sm font-medium text-foreground/80">Kommentar til arrangøren</h3>
                  <label htmlFor={`${formId}-kommentar`} className="sr-only">
                    Kommentar
                  </label>
                  <textarea
                    id={`${formId}-kommentar`}
                    value={kommentar}
                    onChange={(e) => setKommentar(e.target.value)}
                    rows={3}
                    placeholder="Valgfritt"
                    className={inputClass}
                  />
                </div>

                {personValg?.type === "eksisterende" && <input type="hidden" name="personId" value={personValg.id} />}
                {personValg?.type === "ny" && <input type="hidden" name="nyttNavn" value={personValg.navn} />}
                {overordnetValg && <input type="hidden" name="overordnetStatus" value={overordnetValg} />}
                {sporOmKjoring && kjoringValg && <input type="hidden" name="kjoring" value={kjoringValg} />}
                {sporOmKjoring && kjoringValg === "kjorer_med_plass" && kjoringPlasser && (
                  <input type="hidden" name="kjoringPlasser" value={kjoringPlasser} />
                )}
                {deler.map((del) =>
                  svarValg[del.id] ? (
                    <span key={del.id}>
                      <input type="hidden" name="delarrangementId" value={del.id} />
                      <input type="hidden" name="delarrangementStatus" value={svarValg[del.id]} />
                    </span>
                  ) : null,
                )}
                {sporsmal.map((sp) =>
                  sp.id in sporsmalSvar ? (
                    <span key={sp.id}>
                      <input type="hidden" name="sporsmalId" value={sp.id} />
                      <input type="hidden" name="sporsmalSvar" value={sporsmalSvar[sp.id] ? "ja" : "nei"} />
                    </span>
                  ) : null,
                )}
                {allergiListe.map((a) => (
                  <input key={a} type="hidden" name="allergi" value={a} />
                ))}
                <input type="hidden" name="epost" value={epost} />
                <input type="hidden" name="telefon" value={telefon} />
                <input type="hidden" name="kommentar" value={kommentar} />

                <div aria-live="polite">
                  {state.error && (
                    <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm font-medium text-red-600 dark:text-red-400">
                      {state.error}
                    </p>
                  )}
                </div>

                <SubmitButton
                  pendingText="Sender…"
                  disabled={allergiListe.length > 0 && !allergiSamtykke}
                >
                  Send svar
                </SubmitButton>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </form>
  );
}
