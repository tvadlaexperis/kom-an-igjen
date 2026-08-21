"use client";

import { useActionState, useId, useState } from "react";
import { settManedensAnsatt, type ManedensAnsattState } from "@/app/internal/actions";
import { SubmitButton } from "@/components/SubmitButton";

const initialState: ManedensAnsattState = {};

export function ManedensAnsattKort({
  navn,
  begrunnelse,
}: {
  navn: string | null;
  begrunnelse: string | null;
}) {
  const [state, formAction] = useActionState(settManedensAnsatt, initialState);
  const [visSkjema, setVisSkjema] = useState(false);
  const id = useId();

  return (
    <section aria-labelledby={`${id}-heading`} className="rounded-2xl bg-surface p-4">
      <div className="flex items-center justify-between">
        <h2 id={`${id}-heading`} className="text-sm font-semibold">
          Månedens ansatt
        </h2>
        <button
          type="button"
          onClick={() => setVisSkjema((v) => !v)}
          className="rounded-md text-sm font-medium text-primary outline-none transition-opacity active:opacity-60 focus-visible:outline-2 focus-visible:outline-primary"
        >
          {visSkjema ? "Avbryt" : "Endre"}
        </button>
      </div>

      {navn ? (
        <div className="mt-2">
          <p className="text-base font-semibold">{navn}</p>
          {begrunnelse && <p className="mt-1 text-sm text-foreground/70">{begrunnelse}</p>}
        </div>
      ) : (
        <p className="mt-2 text-sm text-foreground/50">Ingen valgt ennå.</p>
      )}

      {visSkjema && (
        <form action={formAction} className="mt-4 flex flex-col gap-3 border-t border-background pt-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-navn`} className="text-sm font-medium text-foreground/80">
              Navn
            </label>
            <input
              id={`${id}-navn`}
              name="navn"
              type="text"
              required
              autoFocus
              className="w-full rounded-xl bg-background px-4 py-2.5 text-base text-foreground placeholder:text-foreground/40"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-begrunnelse`} className="text-sm font-medium text-foreground/80">
              Begrunnelse (valgfritt)
            </label>
            <textarea
              id={`${id}-begrunnelse`}
              name="begrunnelse"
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
