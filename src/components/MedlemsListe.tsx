"use client";

import { useActionState, useEffect, useId, useRef, useState, useTransition } from "react";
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
import { IconPencil, IconPlus, IconTrash } from "@/components/icons";
import { SubmitButton } from "@/components/SubmitButton";

type Medlem = {
  id: string;
  navn: string;
  epost: string | null;
  telefon: string | null;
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
  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-2xl bg-surface p-5">
        <h2 className="text-base font-semibold">Legg til medlem</h2>
        <LeggTilMedlemForm orgSlug={orgSlug} />
      </section>

      <GruppeAdmin orgSlug={orgSlug} grupper={grupper} />

      <section aria-label="Team" className="rounded-2xl bg-surface p-5">
        {medlemmer.length === 0 ? (
          <p className="text-sm text-foreground/50">Ingen medlemmer ennå.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {medlemmer.map((m) => (
              <MedlemRad key={m.id} orgSlug={orgSlug} medlem={m} grupper={grupper} />
            ))}
          </ul>
        )}
      </section>
    </div>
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

function LeggTilMedlemForm({ orgSlug }: { orgSlug: string }) {
  const [state, formAction] = useActionState(leggTilMedlem.bind(null, orgSlug), initialState);
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state !== initialState && !state.error) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="mt-4 flex flex-col gap-3">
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
      <FeilMelding error={state.error} />
      <SubmitButton pendingText="Legger til…">
        <span className="inline-flex items-center gap-2">
          <IconPlus className="h-4 w-4" />
          Legg til medlem
        </span>
      </SubmitButton>
    </form>
  );
}

function GruppeAdmin({ orgSlug, grupper }: { orgSlug: string; grupper: Gruppe[] }) {
  const [state, formAction] = useActionState(leggTilGruppe.bind(null, orgSlug), initialGruppeState);
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state !== initialGruppeState && !state.error) formRef.current?.reset();
  }, [state]);

  return (
    <section aria-labelledby="grupper-heading" className="rounded-2xl bg-surface p-5">
      <h2 id="grupper-heading" className="text-base font-semibold">
        Grupper
      </h2>
      <p className="mt-1 text-sm text-foreground/60">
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
    </section>
  );
}

function GruppeChip({ orgSlug, gruppe }: { orgSlug: string; gruppe: Gruppe }) {
  const [redigerer, setRedigerer] = useState(false);
  const [state, formAction] = useActionState(oppdaterGruppe.bind(null, orgSlug, gruppe.id), initialGruppeState);
  const [isPending, startTransition] = useTransition();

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
    <li className="glass-30 flex items-center gap-1 rounded-full bg-background py-1 pr-1.5 pl-3 text-sm font-medium text-foreground">
      <button
        type="button"
        onClick={() => setRedigerer(true)}
        title={`Endre navn på ${gruppe.navn}`}
        className="transition-colors hover:text-primary"
      >
        {gruppe.navn}
      </button>
      <button
        type="button"
        onClick={() => {
          if (
            !window.confirm(
              `Slette gruppen "${gruppe.navn}"? Den fjernes fra alle medlemmer og eventuelle arrangementer som er avgrenset til den.`,
            )
          )
            return;
          startTransition(() => slettGruppe(orgSlug, gruppe.id));
        }}
        disabled={isPending}
        aria-label={`Slett gruppen ${gruppe.navn}`}
        title={`Slett gruppen ${gruppe.navn}`}
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-foreground/40 outline-none transition-colors hover:bg-red-500/10 hover:text-red-600 active:bg-red-500/20 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 dark:hover:text-red-400"
      >
        <IconTrash className="h-3.5 w-3.5" />
      </button>
    </li>
  );
}

function MedlemRad({ orgSlug, medlem, grupper }: { orgSlug: string; medlem: Medlem; grupper: Gruppe[] }) {
  const [redigerer, setRedigerer] = useState(false);

  if (redigerer) {
    return (
      <RedigerMedlemForm
        orgSlug={orgSlug}
        medlem={medlem}
        grupper={grupper}
        onFerdig={() => setRedigerer(false)}
      />
    );
  }

  return (
    <li className="flex items-center gap-2 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-medium">{medlem.navn}</p>
        <p className="truncate text-sm text-foreground/60">
          {medlem.epost ?? (
            <span className="font-medium text-amber-600 dark:text-amber-400">Mangler e-post</span>
          )}
          {medlem.telefon ? ` · ${medlem.telefon}` : ""}
        </p>
      </div>
      <button
        type="button"
        onClick={() => setRedigerer(true)}
        aria-label={`Rediger ${medlem.navn}`}
        title={`Rediger ${medlem.navn}`}
        className="glass-30 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-foreground/40 outline-none transition-colors hover:bg-primary-hover/15 hover:text-foreground active:bg-primary-hover/25 focus-visible:outline-2 focus-visible:outline-primary"
      >
        <IconPencil className="h-4 w-4" />
      </button>
      <SlettMedlemKnapp orgSlug={orgSlug} medlem={medlem} />
    </li>
  );
}

function GruppeVelger({ orgSlug, medlem, grupper }: { orgSlug: string; medlem: Medlem; grupper: Gruppe[] }) {
  const [valgt, setValgt] = useState<string[]>(medlem.gruppeIder);
  const [, startTransition] = useTransition();

  if (grupper.length === 0) return null;

  function veksle(gruppeId: string) {
    const nyValgt = valgt.includes(gruppeId) ? valgt.filter((id) => id !== gruppeId) : [...valgt, gruppeId];
    setValgt(nyValgt);
    startTransition(() => settPersonGrupper(orgSlug, medlem.id, nyValgt));
  }

  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="text-sm font-medium text-foreground/80">Grupper</legend>
      <div className="flex flex-wrap gap-2">
        {grupper.map((g) => {
          const checked = valgt.includes(g.id);
          return (
            <label
              key={g.id}
              className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                checked ? "bg-primary/10 text-primary" : "bg-background text-foreground/70 hover:text-foreground"
              }`}
            >
              <input type="checkbox" checked={checked} onChange={() => veksle(g.id)} className="sr-only" />
              {g.navn}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function RedigerMedlemForm({
  orgSlug,
  medlem,
  grupper,
  onFerdig,
}: {
  orgSlug: string;
  medlem: Medlem;
  grupper: Gruppe[];
  onFerdig: () => void;
}) {
  const [state, formAction] = useActionState(oppdaterMedlem.bind(null, orgSlug, medlem.id), initialState);
  const id = useId();

  useEffect(() => {
    if (state !== initialState && !state.error) onFerdig();
  }, [state, onFerdig]);

  return (
    <li className="py-3">
      <form action={formAction} className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-navn`} className="text-sm font-medium text-foreground/80">
            Navn
          </label>
          <input
            id={`${id}-navn`}
            name="navn"
            defaultValue={medlem.navn}
            required
            autoFocus
            className={`${inputKlasser} bg-surface`}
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
            defaultValue={medlem.epost ?? ""}
            className={`${inputKlasser} bg-surface`}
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
            defaultValue={medlem.telefon ?? ""}
            className={`${inputKlasser} bg-surface`}
          />
        </div>
        <GruppeVelger orgSlug={orgSlug} medlem={medlem} grupper={grupper} />
        <FeilMelding error={state.error} />
        <div className="flex gap-2">
          <SubmitButton pendingText="Lagrer…">Lagre</SubmitButton>
          <button
            type="button"
            onClick={onFerdig}
            className="h-12 flex-1 rounded-full bg-surface px-6 text-sm font-medium outline-none transition-colors hover:bg-primary-hover/10 active:bg-primary-hover/20 focus-visible:outline-2 focus-visible:outline-primary sm:flex-none"
          >
            Avbryt
          </button>
        </div>
      </form>
    </li>
  );
}

function SlettMedlemKnapp({ orgSlug, medlem }: { orgSlug: string; medlem: Medlem }) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      onClick={() => {
        if (!window.confirm(`Slette ${medlem.navn} fra teamet? Dette kan ikke angres.`)) return;
        startTransition(() => slettMedlem(orgSlug, medlem.id));
      }}
      disabled={isPending}
      aria-label={`Slett ${medlem.navn}`}
      title={`Slett ${medlem.navn}`}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-foreground/40 outline-none transition-colors hover:bg-red-500/10 hover:text-red-600 active:bg-red-500/20 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 dark:hover:text-red-400"
    >
      <IconTrash className="h-4 w-4" />
    </button>
  );
}
