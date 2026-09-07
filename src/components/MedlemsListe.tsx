"use client";

import { useActionState, useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { Button, Dialog, DialogTrigger, Heading, Modal, ModalOverlay } from "react-aria-components";
import {
  leggTilGruppe,
  leggTilMedlem,
  leggTilMedlemmer,
  oppdaterGruppe,
  oppdaterMedlem,
  settPersonAdmin,
  settPersonGrupper,
  slettGruppe,
  slettMedlem,
  type GruppeState,
  type MedlemState,
} from "@/app/(app)/[orgSlug]/medlemmer/actions";
import { IconAlertTriangle, IconCheck, IconClose, IconInfo, IconPlus, IconTrash, IconUsers } from "@/components/icons";
import { HoverLabel } from "@/components/HoverLabel";
import { InfoTooltip } from "@/components/InfoTooltip";
import { SubmitButton } from "@/components/SubmitButton";
import { normaliserAllergi } from "@/lib/allergi";
import {
  epostHarUvanligDomene,
  epostMatcherFornavn,
  parseMasseinnleggelse,
  type MasseinnleggelseRad,
} from "@/lib/masseinnleggelse";

type Medlem = {
  id: string;
  navn: string;
  epost: string | null;
  telefon: string | null;
  allergier: string[];
  verified: boolean;
  erAdmin: boolean;
  gruppeIder: string[];
};

type Gruppe = { id: string; navn: string };

const initialState: MedlemState = {};
const initialGruppeState: GruppeState = {};

const inputKlasser =
  "w-full rounded-xl bg-background px-4 py-3 text-base text-foreground placeholder:text-foreground/40 outline-none focus-visible:outline-2 focus-visible:outline-primary";

export function MedlemsListe({
  orgSlug,
  medlemmer,
  grupper,
}: {
  orgSlug: string;
  medlemmer: Medlem[];
  grupper: Gruppe[];
}) {
  const [sok, setSok] = useState("");
  const [filterGruppe, setFilterGruppe] = useState("alle");
  const [apenMedlemId, setApenMedlemId] = useState<string | null>(null);
  // Speiler om raden som redigeres akkurat nå har ulagrede endringer — satt direkte
  // (ikke via setState) fra RedigerMedlemForm sitt render-kall, siden en ref-mutasjon
  // ikke selv trigger re-render. Brukes til å varsle FØR man bytter til å redigere et
  // annet medlem uten å lagre først (se handleApne).
  const ulagretRef = useRef(false);

  function handleApne(id: string) {
    if (apenMedlemId && apenMedlemId !== id && ulagretRef.current) {
      if (!window.confirm("Du har ulagrede endringer. Forkast dem og bytt til et annet medlem?")) return;
    }
    ulagretRef.current = false;
    setApenMedlemId(id);
  }

  function handleLukk(id: string) {
    ulagretRef.current = false;
    setApenMedlemId((naverende) => (naverende === id ? null : naverende));
  }

  const sokTrimmet = sok.trim().toLowerCase();
  const filtrerte = medlemmer.filter((m) => {
    const matcherSok = sokTrimmet === "" || m.navn.toLowerCase().includes(sokTrimmet);
    const matcherGruppe = filterGruppe === "alle" || m.gruppeIder.includes(filterGruppe);
    return matcherSok && matcherGruppe;
  });
  const antallPerGruppe = new Map(
    grupper.map((g) => [g.id, medlemmer.filter((m) => m.gruppeIder.includes(g.id)).length]),
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Medlemmer</h1>
          <p className="mt-1 text-sm text-foreground/60">
            {medlemmer.length} {medlemmer.length === 1 ? "medlem" : "medlemmer"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <GruppeAdminKnapp orgSlug={orgSlug} grupper={grupper} />
          <LeggTilMedlemKnapp orgSlug={orgSlug} grupper={grupper} medlemmer={medlemmer} />
        </div>
      </div>

      <section aria-label="Medlemsliste" className="overflow-hidden rounded-2xl bg-surface">
        {medlemmer.length > 0 && (
          <div className="flex flex-col gap-3 px-5 pt-5">
            <label htmlFor="medlem-sok" className="sr-only">
              Søk etter navn
            </label>
            <input
              id="medlem-sok"
              type="search"
              value={sok}
              onChange={(e) => setSok(e.target.value)}
              placeholder="Søk etter navn…"
              className={inputKlasser}
            />
            {grupper.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <FilterChip
                  navn="Alle"
                  antall={medlemmer.length}
                  aktiv={filterGruppe === "alle"}
                  onClick={() => setFilterGruppe("alle")}
                />
                {grupper.map((g) => (
                  <FilterChip
                    key={g.id}
                    navn={g.navn}
                    antall={antallPerGruppe.get(g.id) ?? 0}
                    aktiv={filterGruppe === g.id}
                    onClick={() => setFilterGruppe(g.id)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
        {filtrerte.length === 0 ? (
          <p className="px-5 pt-4 pb-5 text-sm text-foreground/50">
            {medlemmer.length === 0 ? "Ingen medlemmer ennå." : "Ingen medlemmer matcher søket."}
          </p>
        ) : (
          <ul className="mt-4 flex flex-col divide-y divide-border">
            {filtrerte.map((m) => (
              <MedlemRad
                key={m.id}
                orgSlug={orgSlug}
                medlem={m}
                grupper={grupper}
                apen={apenMedlemId === m.id}
                onApne={() => handleApne(m.id)}
                onLukk={() => handleLukk(m.id)}
                onDirtyChange={(dirty) => {
                  ulagretRef.current = dirty;
                }}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function FilterChip({
  navn,
  antall,
  aktiv,
  onClick,
}: {
  navn: string;
  antall?: number;
  aktiv: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={aktiv}
      className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
        aktiv ? "bg-primary text-primary-foreground" : "bg-background text-foreground/70 hover:text-foreground"
      }`}
    >
      {navn}
      {antall !== undefined && ` (${antall})`}
    </button>
  );
}

function FeilMelding({ error }: { error?: string }) {
  return (
    <div aria-live="polite">
      {error && (
        <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

// Delt checkbox-chip-fieldset for gruppevalg — brukt både når man legger til
// et nytt medlem og når man endrer et eksisterende medlems grupper
// (GruppeVelger). Et medlem kan tilhøre flere grupper samtidig; kalleren
// bestemmer selv om onSelect skal veksle (multi) eller erstatte (f.eks.
// masseinnleggelsens ett-obligatorisk-valg).
function GruppeChips({
  grupper,
  valgt,
  onSelect,
  navn,
}: {
  grupper: Gruppe[];
  valgt: string[];
  onSelect: (gruppeId: string) => void;
  navn?: string;
}) {
  const fallbackNavn = useId();
  const gruppeNavn = navn ?? fallbackNavn;
  return (
    <div className="flex flex-wrap gap-2">
      {grupper.map((g) => {
        const checked = valgt.includes(g.id);
        return (
          <label
            key={g.id}
            className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
              checked ? "bg-primary text-primary-foreground" : "bg-background text-foreground/70 hover:text-foreground"
            }`}
          >
            <input
              type="checkbox"
              name={gruppeNavn}
              value={g.id}
              checked={checked}
              onChange={() => onSelect(g.id)}
              className="sr-only"
            />
            {g.navn}
          </label>
        );
      })}
    </div>
  );
}

function LeggTilMedlemForm({
  orgSlug,
  grupper,
  onSuccess,
}: {
  orgSlug: string;
  grupper: Gruppe[];
  onSuccess?: () => void;
}) {
  const [state, formAction] = useActionState(leggTilMedlem.bind(null, orgSlug), initialState);
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const standardGruppeId = grupper.find((g) => /konsulent/i.test(g.navn))?.id ?? grupper[0]?.id;
  const [valgteGrupper, setValgteGrupper] = useState<string[]>(standardGruppeId ? [standardGruppeId] : []);

  function veksleGruppe(gruppeId: string) {
    setValgteGrupper((forrige) =>
      forrige.includes(gruppeId) ? forrige.filter((id) => id !== gruppeId) : [...forrige, gruppeId],
    );
  }

  useEffect(() => {
    if (state !== initialState && !state.error) {
      formRef.current?.reset();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- tilbakestiller til standardgruppen etter vellykket innsending, samme mønster som skjema-reset over
      setValgteGrupper(standardGruppeId ? [standardGruppeId] : []);
      onSuccess?.();
    }
  }, [state, standardGruppeId, onSuccess]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-navn`} className="text-sm font-medium text-foreground/80">
            Navn
          </label>
          <input id={`${id}-navn`} name="navn" required autoComplete="name" className={inputKlasser} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-telefon`} className="text-sm font-medium text-foreground/80">
            Telefon (valgfritt)
          </label>
          <input id={`${id}-telefon`} name="telefon" type="tel" autoComplete="tel" className={inputKlasser} />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-1.5">
          <label htmlFor={`${id}-epost`} className="text-sm font-medium text-foreground/80">
            E-post (valgfritt)
          </label>
          <InfoTooltip
            label="Hvorfor er e-post valgfritt?"
            tekst="Du kan sende ut en felles invitasjon, og gjesten kan svare uten å oppgi e-post. Men du får en advarsel når du inviterer noen uten e-post, siden det gjør dem vanskeligere å nå direkte."
          />
        </div>
        <input id={`${id}-epost`} name="epost" type="email" autoComplete="email" className={inputKlasser} />
      </div>
      {grupper.length > 0 && (
        <fieldset className="flex flex-col gap-1.5">
          <legend className="text-sm font-medium text-foreground/80">Grupper</legend>
          <GruppeChips grupper={grupper} valgt={valgteGrupper} onSelect={veksleGruppe} navn="gruppeId" />
        </fieldset>
      )}
      <div className="flex justify-end">
        <SubmitButton pendingText="Legger til…" compact>
          <span className="inline-flex items-center gap-1.5">
            <IconPlus className="h-4 w-4" />
            Legg til
          </span>
        </SubmitButton>
      </div>
      <FeilMelding error={state.error} />
    </form>
  );
}

function LeggTilMedlemKnapp({
  orgSlug,
  grupper,
  medlemmer,
}: {
  orgSlug: string;
  grupper: Gruppe[];
  medlemmer: Medlem[];
}) {
  return (
    <DialogTrigger>
      <Button className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-primary px-3 text-sm font-medium text-primary-foreground outline-none transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-primary active:opacity-80">
        <IconPlus className="h-4 w-4 shrink-0" />
        <span className="sm:hidden">Legg til</span>
        <span className="hidden sm:inline">Legg til medlem</span>
      </Button>
      <ModalOverlay
        className="entering:animate-in entering:fade-in exiting:animate-out exiting:fade-out fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center"
        isDismissable
      >
        <Modal className="entering:animate-in entering:slide-in-from-bottom-4 sm:entering:zoom-in-95 exiting:animate-out exiting:slide-out-to-bottom-4 sm:exiting:zoom-out-95 w-full max-w-lg rounded-t-2xl bg-surface p-6 sm:rounded-2xl">
          <Dialog className="outline-none">
            {({ close }) => (
              <div className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <Heading slot="title" className="text-lg font-semibold tracking-tight">
                    Legg til medlem
                  </Heading>
                  <Button
                    onPress={close}
                    aria-label="Lukk"
                    className="glass-30 shrink-0 rounded-full p-1.5 text-foreground/50 transition-colors hover:bg-primary-hover/15 hover:text-foreground"
                  >
                    <IconClose className="h-5 w-5" />
                  </Button>
                </div>
                <LeggTilMedlemModalInnhold orgSlug={orgSlug} grupper={grupper} medlemmer={medlemmer} close={close} />
              </div>
            )}
          </Dialog>
        </Modal>
      </ModalOverlay>
    </DialogTrigger>
  );
}

function LeggTilMedlemModalInnhold({
  orgSlug,
  grupper,
  medlemmer,
  close,
}: {
  orgSlug: string;
  grupper: Gruppe[];
  medlemmer: Medlem[];
  close: () => void;
}) {
  const [modus, setModus] = useState<"enkelt" | "masse">("enkelt");
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        <FilterChip navn="Ett og ett" aktiv={modus === "enkelt"} onClick={() => setModus("enkelt")} />
        <FilterChip navn="Masseinnleggelse" aktiv={modus === "masse"} onClick={() => setModus("masse")} />
      </div>
      {modus === "enkelt" ? (
        <LeggTilMedlemForm orgSlug={orgSlug} grupper={grupper} onSuccess={close} />
      ) : (
        <MasseinnleggelseFlow orgSlug={orgSlug} grupper={grupper} medlemmer={medlemmer} onFerdig={close} />
      )}
    </div>
  );
}

// To-stegs flyt: lim inn rå tekst ("navn e-post" per linje) → verifiser/rediger
// tolkede rader → legg til alle. Duplikater (e-post finnes allerede) håndteres
// stille av leggTilMedlemmer selv (oppdateres, ikke rapporteres), se claude.md.
function MasseinnleggelseFlow({
  orgSlug,
  grupper,
  medlemmer,
  onFerdig,
}: {
  orgSlug: string;
  grupper: Gruppe[];
  medlemmer: Medlem[];
  onFerdig: () => void;
}) {
  const id = useId();
  const [steg, setSteg] = useState<"lim" | "verifiser">("lim");
  const [tekst, setTekst] = useState("");
  const standardGruppeId = grupper.find((g) => /konsulent/i.test(g.navn))?.id ?? grupper[0]?.id;
  const [gruppeId, setGruppeId] = useState(standardGruppeId ?? "");
  const [rader, setRader] = useState<MasseinnleggelseRad[]>([]);
  const [isPending, startTransition] = useTransition();
  const [serverFeil, setServerFeil] = useState<string | undefined>();
  const [lagtTil, setLagtTil] = useState<number | null>(null);

  const eksisterendeEpostTilNavn = useMemo(() => {
    const kart = new Map<string, string>();
    for (const m of medlemmer) {
      if (m.epost) kart.set(m.epost.trim().toLowerCase(), m.navn);
    }
    return kart;
  }, [medlemmer]);

  const trengerGruppe = grupper.length > 0;
  const kanGaVidere = tekst.trim() !== "" && (!trengerGruppe || gruppeId !== "");
  const manglerNavn = rader.some((r) => r.navn.trim() === "");

  function gaTilVerifisering() {
    setRader(parseMasseinnleggelse(tekst));
    setSteg("verifiser");
  }

  function oppdaterRad(indeks: number, felt: "navn" | "epost", verdi: string) {
    setRader((forrige) =>
      forrige.map((r, i) => (i === indeks ? { ...r, [felt]: felt === "epost" ? verdi || null : verdi } : r)),
    );
  }

  function fjernRad(indeks: number) {
    setRader((forrige) => forrige.filter((_, i) => i !== indeks));
  }

  function leggTilAlle() {
    if (rader.length === 0 || manglerNavn) return;
    setServerFeil(undefined);
    startTransition(() => {
      leggTilMedlemmer(
        orgSlug,
        trengerGruppe ? gruppeId : null,
        rader.map((r) => ({ navn: r.navn.trim(), epost: r.epost?.trim() || null })),
      ).then((resultat) => {
        if ("error" in resultat) setServerFeil(resultat.error);
        else setLagtTil(resultat.lagtTil);
      });
    });
  }

  if (lagtTil !== null) {
    return (
      <div role="status" aria-live="polite" className="flex flex-col items-center gap-3 py-4 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <IconCheck className="h-6 w-6 text-primary" />
        </span>
        <p className="text-base font-medium">
          {lagtTil} {lagtTil === 1 ? "medlem lagt til" : "medlemmer lagt til"}
        </p>
        <button
          type="button"
          onClick={onFerdig}
          className="mt-2 h-9 rounded-full bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80"
        >
          Ferdig
        </button>
      </div>
    );
  }

  if (steg === "lim") {
    return (
      <div className="flex flex-col gap-3">
        {trengerGruppe && (
          <fieldset className="flex flex-col gap-1.5">
            <legend className="text-sm font-medium text-foreground/80">Gruppe</legend>
            <GruppeChips
              grupper={grupper}
              valgt={gruppeId ? [gruppeId] : []}
              onSelect={setGruppeId}
              navn="masseGruppeId"
            />
          </fieldset>
        )}
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-tekst`} className="text-sm font-medium text-foreground/80">
            Lim inn ett medlem per linje
          </label>
          <textarea
            id={`${id}-tekst`}
            value={tekst}
            onChange={(e) => setTekst(e.target.value)}
            rows={8}
            placeholder={"Ola Nordmann ola.nordmann@firma.no\nKari Nordmann kari.nordmann@firma.no"}
            className={`${inputKlasser} resize-none`}
          />
        </div>
        <StegIndikator aktivIndeks={0} />
        <div className="flex justify-end">
          <button
            type="button"
            onClick={gaTilVerifisering}
            disabled={!kanGaVidere}
            className="h-9 rounded-full bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80 disabled:opacity-40"
          >
            Neste: Verifiser
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {rader.length === 0 ? (
        <p className="text-sm text-foreground/50">Fant ingen rader å legge til.</p>
      ) : (
        <ul className="tynn-scroll flex max-h-80 flex-col gap-2 overflow-y-auto">
          {rader.map((rad, i) => {
            const advarsel = !epostMatcherFornavn(rad.navn, rad.epost);
            const uvanligDomene = epostHarUvanligDomene(rad.epost);
            const eksisterendeNavn = rad.epost ? eksisterendeEpostTilNavn.get(rad.epost.trim().toLowerCase()) : undefined;
            return (
              <li key={i} className="flex flex-col gap-1.5 rounded-xl bg-background p-3">
                <div className="flex items-center gap-2">
                  <input
                    value={rad.navn}
                    onChange={(e) => oppdaterRad(i, "navn", e.target.value)}
                    placeholder="Navn"
                    aria-label="Navn"
                    className="min-w-0 flex-1 rounded-lg bg-surface px-3 py-2 text-sm outline-none focus-visible:outline-2 focus-visible:outline-primary"
                  />
                  <input
                    value={rad.epost ?? ""}
                    onChange={(e) => oppdaterRad(i, "epost", e.target.value)}
                    placeholder="E-post"
                    aria-label="E-post"
                    type="email"
                    className="min-w-0 flex-1 rounded-lg bg-surface px-3 py-2 text-sm outline-none focus-visible:outline-2 focus-visible:outline-primary"
                  />
                  <button
                    type="button"
                    onClick={() => fjernRad(i)}
                    aria-label={`Fjern raden for ${rad.navn || "denne personen"}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-foreground/40 transition-colors hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400"
                  >
                    <IconClose className="h-4 w-4" />
                  </button>
                </div>
                {advarsel && (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                    <IconAlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    Navn og e-post stemmer kanskje ikke overens
                  </p>
                )}
                {uvanligDomene && (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                    <IconAlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    Uvanlig e-postdomene — sjekk at adressen stemmer
                  </p>
                )}
                {eksisterendeNavn && (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-primary">
                    <IconInfo className="h-3.5 w-3.5 shrink-0" />
                    Finnes fra før som {eksisterendeNavn} — oppdaterer denne i stedet for å opprette ny
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <FeilMelding error={manglerNavn ? "Alle rader må ha et navn." : serverFeil} />
      <StegIndikator aktivIndeks={isPending ? 2 : 1} />
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => setSteg("lim")}
          className="h-9 rounded-full bg-background px-3 text-sm font-medium transition-colors hover:bg-primary-hover/10 active:bg-primary-hover/20"
        >
          Tilbake
        </button>
        <button
          type="button"
          onClick={leggTilAlle}
          disabled={rader.length === 0 || manglerNavn || isPending}
          className="h-9 rounded-full bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80 disabled:opacity-40"
        >
          {isPending ? "Legger til…" : `Legg til ${rader.length} ${rader.length === 1 ? "medlem" : "medlemmer"}`}
        </button>
      </div>
    </div>
  );
}

const MASSEINNLEGGELSE_STEG = ["Lim inn", "Verifiser", "Legg til"];

function StegIndikator({ aktivIndeks }: { aktivIndeks: number }) {
  return (
    <ol className="flex items-center justify-center gap-1.5" aria-label="Fremdrift">
      {MASSEINNLEGGELSE_STEG.map((navn, i) => (
        <li key={i} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full transition-colors ${i <= aktivIndeks ? "bg-primary" : "bg-foreground/15"}`}
          />
          <span className={`text-xs font-medium ${i === aktivIndeks ? "text-foreground" : "text-foreground/40"}`}>
            {navn}
          </span>
          {i < MASSEINNLEGGELSE_STEG.length - 1 && <span aria-hidden="true" className="h-px w-3 bg-foreground/15" />}
        </li>
      ))}
    </ol>
  );
}

// Grupper administreres sjelden — kun ved oppsett, nesten aldri etterpå — så
// UI-en bak en knapp+modal i stedet for en alltid synlig seksjon på medlemssiden.
function GruppeAdminKnapp({ orgSlug, grupper }: { orgSlug: string; grupper: Gruppe[] }) {
  return (
    <DialogTrigger>
      <Button
        aria-label="Administrer grupper"
        className="glass-30 flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-primary/10 px-3 text-sm font-medium text-primary transition-colors hover:bg-primary-hover/15 active:bg-primary-hover/25"
      >
        <IconUsers className="h-4 w-4" />
        Grupper
      </Button>
      <ModalOverlay
        className="entering:animate-in entering:fade-in exiting:animate-out exiting:fade-out fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center"
        isDismissable
      >
        <Modal className="entering:animate-in entering:slide-in-from-bottom-4 sm:entering:zoom-in-95 exiting:animate-out exiting:slide-out-to-bottom-4 sm:exiting:zoom-out-95 w-full max-w-sm rounded-t-2xl bg-surface p-6 sm:rounded-2xl">
          <Dialog className="outline-none">
            {({ close }) => (
              <div className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <Heading slot="title" className="text-lg font-semibold tracking-tight">
                    Grupper
                  </Heading>
                  <Button
                    onPress={close}
                    aria-label="Lukk"
                    className="glass-30 shrink-0 rounded-full p-1.5 text-foreground/50 transition-colors hover:bg-primary-hover/15 hover:text-foreground"
                  >
                    <IconClose className="h-5 w-5" />
                  </Button>
                </div>
                <GruppeAdminInnhold orgSlug={orgSlug} grupper={grupper} />
              </div>
            )}
          </Dialog>
        </Modal>
      </ModalOverlay>
    </DialogTrigger>
  );
}

function GruppeAdminInnhold({ orgSlug, grupper }: { orgSlug: string; grupper: Gruppe[] }) {
  const [state, formAction] = useActionState(leggTilGruppe.bind(null, orgSlug), initialGruppeState);
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state !== initialGruppeState && !state.error) formRef.current?.reset();
  }, [state]);

  return (
    <div className="flex flex-col gap-1">
      <p className="text-sm text-foreground/60">
        Brukes til å avgrense hvem som er invitert når du oppretter et arrangement.
      </p>
      {grupper.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {grupper.map((g) => (
            <GruppeChip key={g.id} orgSlug={orgSlug} gruppe={g} />
          ))}
        </ul>
      )}
      <form ref={formRef} action={formAction} className="mt-4 flex gap-2">
        <label htmlFor={`${id}-ny-gruppe`} className="sr-only">
          Ny gruppe
        </label>
        <input
          id={`${id}-ny-gruppe`}
          name="navn"
          required
          placeholder="F.eks. Senior Konsulenter"
          className={inputKlasser}
        />
        <button
          type="submit"
          title="Legg til gruppe"
          className="glass-30 flex h-12 shrink-0 items-center justify-center rounded-full bg-primary/10 px-4 text-sm font-medium text-primary transition-colors active:bg-primary/20"
        >
          <IconPlus className="h-4 w-4" />
        </button>
      </form>
      <FeilMelding error={state.error} />
    </div>
  );
}

function GruppeChip({ orgSlug, gruppe }: { orgSlug: string; gruppe: Gruppe }) {
  const [redigerer, setRedigerer] = useState(false);
  const [state, formAction] = useActionState(oppdaterGruppe.bind(null, orgSlug, gruppe.id), initialGruppeState);
  const [isPending, startTransition] = useTransition();
  const [slettFeil, setSlettFeil] = useState<string | undefined>();

  // Lukker redigeringsmodus når en innsending lykkes — bevisst satt under render
  // (React sitt "juster state når en verdi endrer seg"-mønster), ikke i en
  // useEffect, siden en synkron setState i en effekt trigger en ekstra,
  // unødvendig render-runde.
  const [forrigeState, setForrigeState] = useState(state);
  if (state !== forrigeState) {
    setForrigeState(state);
    if (state !== initialGruppeState && !state.error) setRedigerer(false);
  }

  if (redigerer) {
    return (
      <li className="flex flex-col gap-1">
        <form action={formAction} className="flex items-center gap-1.5">
          <label className="sr-only" htmlFor={`gruppe-navn-${gruppe.id}`}>
            Navn på gruppe
          </label>
          <input
            id={`gruppe-navn-${gruppe.id}`}
            name="navn"
            defaultValue={gruppe.navn}
            autoFocus
            required
            className="w-36 rounded-full bg-background px-3 py-1.5 text-sm text-foreground outline-none focus-visible:outline-2 focus-visible:outline-primary"
          />
          <button
            type="submit"
            title="Lagre"
            className="rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80"
          >
            Lagre
          </button>
          <button
            type="button"
            onClick={() => setRedigerer(false)}
            className="rounded-full px-2 py-1.5 text-xs font-medium text-foreground/50 transition-colors hover:text-foreground"
          >
            Avbryt
          </button>
        </form>
        <FeilMelding error={state.error} />
      </li>
    );
  }

  return (
    <li className="flex flex-col gap-1">
      <div className="glass-30 flex items-center gap-1 rounded-full bg-background py-1 pr-1.5 pl-3 text-sm font-medium text-foreground">
        <button
          type="button"
          onClick={() => setRedigerer(true)}
          title={`Endre navn på ${gruppe.navn}`}
          className="transition-colors hover:text-primary"
        >
          {gruppe.navn}
        </button>
        <HoverLabel tekst={`Slett gruppen ${gruppe.navn}`} align="end">
          <button
            type="button"
            onClick={() => {
              if (
                !window.confirm(
                  `Slette gruppen "${gruppe.navn}"? Den fjernes fra alle medlemmer og eventuelle arrangementer som er avgrenset til den.`,
                )
              )
                return;
              setSlettFeil(undefined);
              startTransition(() => {
                slettGruppe(orgSlug, gruppe.id).then((resultat) => {
                  if (resultat.error) setSlettFeil(resultat.error);
                });
              });
            }}
            disabled={isPending}
            aria-label={`Slett gruppen ${gruppe.navn}`}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-foreground/40 outline-none transition-colors hover:bg-red-500/10 hover:text-red-600 active:bg-red-500/20 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 dark:hover:text-red-400"
          >
            <IconTrash className="h-3.5 w-3.5" />
          </button>
        </HoverLabel>
      </div>
      <FeilMelding error={slettFeil} />
    </li>
  );
}

function MedlemRad({
  orgSlug,
  medlem,
  grupper,
  apen,
  onApne,
  onLukk,
  onDirtyChange,
}: {
  orgSlug: string;
  medlem: Medlem;
  grupper: Gruppe[];
  apen: boolean;
  onApne: () => void;
  onLukk: () => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  if (apen) {
    return (
      <RedigerMedlemForm
        orgSlug={orgSlug}
        medlem={medlem}
        grupper={grupper}
        onFerdig={onLukk}
        onDirtyChange={onDirtyChange}
      />
    );
  }

  const medlemGrupper = grupper.filter((g) => medlem.gruppeIder.includes(g.id));
  const manglerGruppe = grupper.length > 0 && medlem.gruppeIder.length === 0;
  const allergier = medlem.allergier.map(normaliserAllergi).filter(Boolean);

  const badgeRad = allergier.length > 0 || manglerGruppe || medlemGrupper.length > 0;

  return (
    <li className="flex flex-col transition-colors hover:bg-primary/10 sm:flex-row sm:items-center sm:gap-2">
      <div className="flex min-w-0 flex-1 items-center gap-1">
        <button
          type="button"
          onClick={onApne}
          aria-label={`Rediger ${medlem.navn}`}
          title={`Rediger ${medlem.navn}`}
          className="flex min-w-0 flex-1 items-center gap-3 py-4 pl-5 pr-3 text-left outline-none focus-visible:outline-2 focus-visible:outline-primary"
        >
          <div
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary"
          >
            {medlem.navn.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <p className="font-medium">{medlem.navn}</p>
              {medlem.erAdmin && (
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                  Admin
                </span>
              )}
              {!medlem.verified && (
                <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                  Venter godkjenning
                </span>
              )}
            </div>
            <p className="mt-0.5 hidden items-center gap-x-1.5 text-sm text-foreground/60 sm:flex sm:flex-wrap">
              <span>
                {medlem.epost ?? (
                  <span className="font-medium text-amber-600 dark:text-amber-400">Mangler e-post</span>
                )}
              </span>
              {medlem.telefon && <span>· {medlem.telefon}</span>}
              {allergier.length > 0 && (
                <span className="flex flex-wrap items-center gap-1">
                  {allergier.map((a) => (
                    <span
                      key={a}
                      className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary"
                    >
                      {a}
                    </span>
                  ))}
                </span>
              )}
            </p>
          </div>
        </button>
        <div className="pr-5 sm:hidden">
          <SlettMedlemKnapp orgSlug={orgSlug} medlem={medlem} />
        </div>
      </div>

      {badgeRad && (
        <div className="flex items-center justify-between gap-2 px-5 pb-4 sm:hidden">
          <div className="flex flex-wrap items-center gap-1">
            {allergier.map((a) => (
              <span
                key={a}
                className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary"
              >
                {a}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {manglerGruppe && (
              <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-[11px] font-medium text-red-600 dark:text-red-400">
                Mangler gruppe
              </span>
            )}
            {medlemGrupper.map((g) => (
              <span
                key={g.id}
                className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground"
              >
                {g.navn}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="hidden shrink-0 flex-wrap items-center justify-end gap-1.5 sm:flex">
        {manglerGruppe && (
          <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-[11px] font-medium text-red-600 dark:text-red-400">
            Mangler gruppe
          </span>
        )}
        {medlemGrupper.map((g) => (
          <span
            key={g.id}
            className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground"
          >
            {g.navn}
          </span>
        ))}
      </div>
      <div className="hidden pr-5 sm:block">
        <SlettMedlemKnapp orgSlug={orgSlug} medlem={medlem} />
      </div>
    </li>
  );
}

function GruppeVelger({ orgSlug, medlem, grupper }: { orgSlug: string; medlem: Medlem; grupper: Gruppe[] }) {
  const [valgt, setValgt] = useState<string[]>(medlem.gruppeIder);
  const [, startTransition] = useTransition();

  if (grupper.length === 0) return null;

  function velgGruppe(gruppeId: string) {
    const neste = valgt.includes(gruppeId) ? valgt.filter((id) => id !== gruppeId) : [...valgt, gruppeId];
    setValgt(neste);
    startTransition(() => settPersonGrupper(orgSlug, medlem.id, neste));
  }

  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="text-sm font-medium text-foreground/80">Grupper</legend>
      <GruppeChips grupper={grupper} valgt={valgt} onSelect={velgGruppe} />
    </fieldset>
  );
}

// Instant-lagring, samme mønster som GruppeVelger. Ingen handling håndhever ennå
// erAdmin-flagget (se validated-roaming-falcon.md Del 6), så en redigerbar boks gir
// ingen ny makt til noen — det gjør den trygg å legge til før tillatelsesmatrisen finnes.
function AdminVelger({ orgSlug, medlem }: { orgSlug: string; medlem: Medlem }) {
  const id = useId();
  const [erAdmin, setErAdmin] = useState(medlem.erAdmin);
  const [, startTransition] = useTransition();

  function veksle() {
    const neste = !erAdmin;
    setErAdmin(neste);
    startTransition(() => settPersonAdmin(orgSlug, medlem.id, neste));
  }

  return (
    <label htmlFor={id} className="flex items-center gap-2 text-sm font-medium text-foreground/80">
      <input
        id={id}
        type="checkbox"
        checked={erAdmin}
        onChange={veksle}
        className="h-4 w-4 rounded border-border text-primary focus-visible:outline-2 focus-visible:outline-primary"
      />
      Admin
    </label>
  );
}

function RedigerMedlemForm({
  orgSlug,
  medlem,
  grupper,
  onFerdig,
  onDirtyChange,
}: {
  orgSlug: string;
  medlem: Medlem;
  grupper: Gruppe[];
  onFerdig: () => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const [state, formAction] = useActionState(oppdaterMedlem.bind(null, orgSlug, medlem.id), initialState);
  const id = useId();
  const [navn, setNavn] = useState(medlem.navn);
  const [epost, setEpost] = useState(medlem.epost ?? "");
  const [telefon, setTelefon] = useState(medlem.telefon ?? "");

  // Gruppevalg (GruppeVelger) lagres for seg selv med det samme man klikker en chip
  // (settPersonGrupper), så det regnes ikke med i "ulagret"-sjekken her — kun
  // navn/e-post/telefon krever et eksplisitt Lagre-trykk.
  const dirty = navn !== medlem.navn || epost !== (medlem.epost ?? "") || telefon !== (medlem.telefon ?? "");

  // Meldes til MedlemsListe (via ref, ikke setState) hver render — trygt siden en
  // ref-mutasjon ikke selv trigger et nytt render og dermed ikke kan loope.
  onDirtyChange(dirty);

  useEffect(() => {
    if (state !== initialState && !state.error) onFerdig();
  }, [state, onFerdig]);

  // Fanger faktisk sidenavigasjon/lukking av fane med ulagrede endringer — dekker
  // ikke Next.js sin client-side Link-navigasjon (ingen ekte unload skjer da), men
  // det er en kjent begrensning ved denne typen varsel.
  useEffect(() => {
    if (!dirty) return;
    function handler(e: BeforeUnloadEvent) {
      e.preventDefault();
    }
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  function handleAvbryt() {
    if (dirty && !window.confirm(`Forkaste ulagrede endringer for ${medlem.navn}?`)) return;
    onFerdig();
  }

  return (
    <li className="px-5 py-4">
      <form action={formAction} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-navn`} className="text-sm font-medium text-foreground/80">
              Navn
            </label>
            <input
              id={`${id}-navn`}
              name="navn"
              autoComplete="name"
              value={navn}
              onChange={(e) => setNavn(e.target.value)}
              required
              autoFocus
              className={inputKlasser}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-epost`} className="text-sm font-medium text-foreground/80">
              E-post
            </label>
            <input
              id={`${id}-epost`}
              name="epost"
              type="email"
              autoComplete="email"
              value={epost}
              onChange={(e) => setEpost(e.target.value)}
              className={inputKlasser}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-telefon`} className="text-sm font-medium text-foreground/80">
              Telefon
            </label>
            <input
              id={`${id}-telefon`}
              name="telefon"
              type="tel"
              autoComplete="tel"
              value={telefon}
              onChange={(e) => setTelefon(e.target.value)}
              className={inputKlasser}
            />
          </div>
        </div>
        <GruppeVelger orgSlug={orgSlug} medlem={medlem} grupper={grupper} />
        <AdminVelger orgSlug={orgSlug} medlem={medlem} />
        <FeilMelding error={state.error} />
        {dirty && (
          <p className="text-sm font-medium text-amber-600 dark:text-amber-400">Du har ulagrede endringer.</p>
        )}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={handleAvbryt}
            className="h-12 flex-1 rounded-full bg-background px-6 text-sm font-medium outline-none transition-colors hover:bg-primary-hover/10 active:bg-primary-hover/20 focus-visible:outline-2 focus-visible:outline-primary sm:flex-none"
          >
            Avbryt
          </button>
          <SubmitButton pendingText="Lagrer…">Lagre</SubmitButton>
        </div>
      </form>
    </li>
  );
}

function SlettMedlemKnapp({ orgSlug, medlem }: { orgSlug: string; medlem: Medlem }) {
  const [isPending, startTransition] = useTransition();

  return (
    <HoverLabel tekst={`Slett ${medlem.navn}`} align="end">
      <button
        type="button"
        onClick={() => {
          if (!window.confirm(`Slette ${medlem.navn} fra teamet? Dette kan ikke angres.`)) return;
          startTransition(() => slettMedlem(orgSlug, medlem.id));
        }}
        disabled={isPending}
        aria-label={`Slett ${medlem.navn}`}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-foreground/40 outline-none transition-colors hover:bg-red-500/10 hover:text-red-600 active:bg-red-500/20 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 dark:hover:text-red-400"
      >
        <IconTrash className="h-4 w-4" />
      </button>
    </HoverLabel>
  );
}
