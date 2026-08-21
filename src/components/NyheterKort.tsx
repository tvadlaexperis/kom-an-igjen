"use client";

import { useActionState, useId, useState } from "react";
import { leggTilNyhet, type NyhetState } from "@/app/internal/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { OSLO_TIDSSONE } from "@/lib/tidssone";

const initialState: NyhetState = {};

const datoFormat = new Intl.DateTimeFormat("nb-NO", { day: "numeric", month: "short", timeZone: OSLO_TIDSSONE });

type Nyhet = { id: string; tittel: string; tekst: string; opprettet: Date };

export function NyheterKort({ nyheter }: { nyheter: Nyhet[] }) {
  const [state, formAction] = useActionState(leggTilNyhet, initialState);
  const [visSkjema, setVisSkjema] = useState(false);
  const id = useId();

  return (
    <section aria-labelledby={`${id}-heading`} className="rounded-2xl bg-surface p-4">
      <div className="flex items-center justify-between">
        <h2 id={`${id}-heading`} className="text-sm font-semibold">
          Nyheter
        </h2>
        <button
          type="button"
          onClick={() => setVisSkjema((v) => !v)}
          className="rounded-md text-sm font-medium text-primary outline-none transition-opacity active:opacity-60 focus-visible:outline-2 focus-visible:outline-primary"
        >
          {visSkjema ? "Avbryt" : "Legg til"}
        </button>
      </div>

      {nyheter.length === 0 ? (
        <p className="mt-2 text-sm text-foreground/50">Ingen nyheter ennå.</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2">
          {nyheter.map((n) => (
            <li key={n.id} className="rounded-xl bg-background p-3">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm font-medium">{n.tittel}</p>
                <span className="shrink-0 text-xs text-foreground/40">{datoFormat.format(n.opprettet)}</span>
              </div>
              <p className="mt-1 text-sm text-foreground/70">{n.tekst}</p>
            </li>
          ))}
        </ul>
      )}

      {visSkjema && (
        <form action={formAction} className="mt-4 flex flex-col gap-3 border-t border-background pt-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-tittel`} className="text-sm font-medium text-foreground/80">
              Tittel
            </label>
            <input
              id={`${id}-tittel`}
              name="tittel"
              type="text"
              required
              autoFocus
              className="w-full rounded-xl bg-background px-4 py-2.5 text-base text-foreground placeholder:text-foreground/40"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-tekst`} className="text-sm font-medium text-foreground/80">
              Tekst
            </label>
            <textarea
              id={`${id}-tekst`}
              name="tekst"
              required
              rows={2}
              className="w-full rounded-xl bg-background px-4 py-2.5 text-base text-foreground placeholder:text-foreground/40"
            />
          </div>
          <div aria-live="polite">
            {state.feil && <p className="text-sm font-medium text-red-600 dark:text-red-400">{state.feil}</p>}
            {state.melding && <p className="text-sm font-medium text-primary">{state.melding}</p>}
          </div>
          <div className="flex justify-end">
            <SubmitButton pendingText="Lagrer…">Lagre</SubmitButton>
          </div>
        </form>
      )}
    </section>
  );
}
