"use client";

import { useActionState, useEffect, useId, useRef, useState, useTransition } from "react";
import {
  leggTilMedlem,
  oppdaterMedlem,
  slettMedlem,
  type MedlemState,
} from "@/app/(app)/[orgSlug]/medlemmer/actions";
import { IconPencil, IconPlus, IconTrash } from "@/components/icons";
import { SubmitButton } from "@/components/SubmitButton";

type Medlem = {
  id: string;
  navn: string;
  epost: string | null;
  telefon: string | null;
};

const initialState: MedlemState = {};

const inputKlasser =
  "w-full rounded-xl bg-background px-4 py-3 text-base text-foreground placeholder:text-foreground/40 outline-none focus-visible:outline-2 focus-visible:outline-primary";

export function MedlemsListe({ orgSlug, medlemmer }: { orgSlug: string; medlemmer: Medlem[] }) {
  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-2xl bg-surface p-5">
        <h2 className="text-base font-semibold">Legg til medlem</h2>
        <LeggTilMedlemForm orgSlug={orgSlug} />
      </section>

      <section aria-labelledby="team-heading" className="rounded-2xl bg-surface p-5">
        <h2 id="team-heading" className="text-base font-semibold">
          Team
        </h2>
        {medlemmer.length === 0 ? (
          <p className="mt-3 text-sm text-foreground/50">Ingen medlemmer ennå.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {medlemmer.map((m) => (
              <MedlemRad key={m.id} orgSlug={orgSlug} medlem={m} />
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

function MedlemRad({ orgSlug, medlem }: { orgSlug: string; medlem: Medlem }) {
  const [redigerer, setRedigerer] = useState(false);

  if (redigerer) {
    return <RedigerMedlemForm orgSlug={orgSlug} medlem={medlem} onFerdig={() => setRedigerer(false)} />;
  }

  return (
    <li className="flex items-center gap-2 rounded-xl bg-background p-3">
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
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-foreground/40 outline-none transition-colors hover:bg-primary-hover/15 hover:text-foreground active:bg-primary-hover/25 focus-visible:outline-2 focus-visible:outline-primary"
      >
        <IconPencil className="h-4 w-4" />
      </button>
      <SlettMedlemKnapp orgSlug={orgSlug} medlem={medlem} />
    </li>
  );
}

function RedigerMedlemForm({
  orgSlug,
  medlem,
  onFerdig,
}: {
  orgSlug: string;
  medlem: Medlem;
  onFerdig: () => void;
}) {
  const [state, formAction] = useActionState(oppdaterMedlem.bind(null, orgSlug, medlem.id), initialState);
  const id = useId();

  useEffect(() => {
    if (state !== initialState && !state.error) onFerdig();
  }, [state, onFerdig]);

  return (
    <li className="rounded-xl bg-background p-3">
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
