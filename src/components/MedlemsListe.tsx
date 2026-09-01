"use client";

import { useActionState, useEffect, useId, useRef, useState, useTransition } from "react";
import { Button, Dialog, DialogTrigger, Heading, Modal, ModalOverlay } from "react-aria-components";
import {
  leggTilGruppe,
  leggTilMedlem,
  oppdaterGruppe,
  oppdaterMedlem,
  settPersonGrupper,
  slettGruppe,
  slettMedlem,
  type GruppeState,
  type MedlemState,
} from "@/app/(app)/[orgSlug]/medlemmer/actions";
import { IconClose, IconPlus, IconTrash, IconUsers } from "@/components/icons";
import { HoverLabel } from "@/components/HoverLabel";
import { SubmitButton } from "@/components/SubmitButton";
import { normaliserAllergi } from "@/lib/allergi";

type Medlem = {
  id: string;
  navn: string;
  epost: string | null;
  telefon: string | null;
  allergier: string[];
  verified: boolean;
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

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-2xl bg-surface p-5">
        <h2 className="text-base font-semibold">Legg til medlem</h2>
        <LeggTilMedlemForm orgSlug={orgSlug} grupper={grupper} />
      </section>

      <section aria-labelledby="team-heading" className="overflow-hidden rounded-2xl bg-surface">
        <div className="flex items-center justify-between gap-3 px-5 pt-5">
          <h2 id="team-heading" className="text-base font-semibold">
            Team
          </h2>
          <GruppeAdminKnapp orgSlug={orgSlug} grupper={grupper} />
        </div>
        {medlemmer.length > 0 && (
          <div className="flex flex-col gap-3 px-5 pt-3">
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
                <FilterChip navn="Alle" aktiv={filterGruppe === "alle"} onClick={() => setFilterGruppe("alle")} />
                {grupper.map((g) => (
                  <FilterChip
                    key={g.id}
                    navn={g.navn}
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

function FilterChip({ navn, aktiv, onClick }: { navn: string; aktiv: boolean; onClick: () => void }) {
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

// Delt radio-chip-fieldset for gruppevalg (ett medlem tilhører kun én gruppe) —
// brukt både når man legger til et nytt medlem og når man endrer et eksisterende
// medlems gruppe (GruppeVelger).
function GruppeChips({
  grupper,
  valgt,
  onSelect,
  navn,
}: {
  grupper: Gruppe[];
  valgt: string;
  onSelect: (gruppeId: string) => void;
  navn?: string;
}) {
  const fallbackNavn = useId();
  const gruppeNavn = navn ?? fallbackNavn;
  return (
    <div className="flex flex-wrap gap-2">
      {grupper.map((g) => {
        const checked = valgt === g.id;
        return (
          <label
            key={g.id}
            className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
              checked ? "bg-primary text-primary-foreground" : "bg-background text-foreground/70 hover:text-foreground"
            }`}
          >
            <input
              type="radio"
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

function LeggTilMedlemForm({ orgSlug, grupper }: { orgSlug: string; grupper: Gruppe[] }) {
  const [state, formAction] = useActionState(leggTilMedlem.bind(null, orgSlug), initialState);
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const standardGruppeId = grupper.find((g) => /konsulent/i.test(g.navn))?.id ?? grupper[0]?.id;
  const [valgtGruppe, setValgtGruppe] = useState(standardGruppeId ?? "");

  useEffect(() => {
    if (state !== initialState && !state.error) {
      formRef.current?.reset();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- tilbakestiller til standardgruppen etter vellykket innsending, samme mønster som skjema-reset over
      setValgtGruppe(standardGruppeId ?? "");
    }
  }, [state, standardGruppeId]);

  return (
    <form ref={formRef} action={formAction} className="mt-4 flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-navn`} className="text-sm font-medium text-foreground/80">
            Navn
          </label>
          <input id={`${id}-navn`} name="navn" required autoComplete="name" className={inputKlasser} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-epost`} className="text-sm font-medium text-foreground/80">
            E-post (valgfritt)
          </label>
          <input id={`${id}-epost`} name="epost" type="email" autoComplete="email" className={inputKlasser} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-telefon`} className="text-sm font-medium text-foreground/80">
            Telefon (valgfritt)
          </label>
          <input id={`${id}-telefon`} name="telefon" type="tel" autoComplete="tel" className={inputKlasser} />
        </div>
      </div>
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        {grupper.length > 0 && (
          <fieldset className="flex flex-col gap-1.5">
            <legend className="text-sm font-medium text-foreground/80">Gruppe</legend>
            <GruppeChips grupper={grupper} valgt={valgtGruppe} onSelect={setValgtGruppe} navn="gruppeId" />
          </fieldset>
        )}
        <SubmitButton pendingText="Legger til…">
          <span className="inline-flex items-center gap-2">
            <IconPlus className="h-4 w-4" />
            Legg til medlem
          </span>
        </SubmitButton>
      </div>
      <FeilMelding error={state.error} />
    </form>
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

  useEffect(() => {
    if (state !== initialGruppeState && !state.error) setRedigerer(false);
  }, [state]);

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
        <HoverLabel tekst={`Slett gruppen ${gruppe.navn}`}>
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

  return (
    <li className="flex items-center transition-colors hover:bg-primary/10">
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
            {!medlem.verified && (
              <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                Venter godkjenning
              </span>
            )}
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
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-sm text-foreground/60">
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
      <div className="pr-5">
        <SlettMedlemKnapp orgSlug={orgSlug} medlem={medlem} />
      </div>
    </li>
  );
}

function GruppeVelger({ orgSlug, medlem, grupper }: { orgSlug: string; medlem: Medlem; grupper: Gruppe[] }) {
  const [valgt, setValgt] = useState(medlem.gruppeIder[0] ?? "");
  const [, startTransition] = useTransition();

  if (grupper.length === 0) return null;

  function velgGruppe(gruppeId: string) {
    setValgt(gruppeId);
    startTransition(() => settPersonGrupper(orgSlug, medlem.id, [gruppeId]));
  }

  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="text-sm font-medium text-foreground/80">Gruppe</legend>
      <GruppeChips grupper={grupper} valgt={valgt} onSelect={velgGruppe} />
    </fieldset>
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
    <HoverLabel tekst={`Slett ${medlem.navn}`}>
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
