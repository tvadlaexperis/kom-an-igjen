"use client";

import { useActionState, useId, useState } from "react";
import { opprettArrangement, type OpprettArrangementState } from "@/app/opprett/actions";
import { SubmitButton } from "@/components/SubmitButton";

const inputClass =
  "w-full rounded-xl border border-border bg-surface px-4 py-3 text-base text-foreground placeholder:text-foreground/40";
const labelClass = "text-sm font-medium text-foreground/80";
const cardClass = "rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-border";

type DelRad = { key: string; navn: string; tidspunkt: string; middag: boolean };

const initialState: OpprettArrangementState = {};

export function OpprettForm() {
  const [state, formAction] = useActionState(opprettArrangement, initialState);
  const [delrader, setDelrader] = useState<DelRad[]>([]);
  const formId = useId();

  function leggTilDelarrangement() {
    setDelrader((rader) => [
      ...rader,
      { key: `${Date.now()}-${rader.length}`, navn: "", tidspunkt: "", middag: false },
    ]);
  }

  function fjernDelarrangement(key: string) {
    setDelrader((rader) => rader.filter((r) => r.key !== key));
  }

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <div className={cardClass}>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${formId}-tittel`} className={labelClass}>
              Tittel
            </label>
            <input
              id={`${formId}-tittel`}
              name="tittel"
              type="text"
              required
              placeholder="F.eks. Innedag + minigolf"
              className={inputClass}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${formId}-tidspunkt`} className={labelClass}>
              Tidspunkt
            </label>
            <input
              id={`${formId}-tidspunkt`}
              name="tidspunkt"
              type="datetime-local"
              required
              className={inputClass}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${formId}-sted`} className={labelClass}>
              Sted
            </label>
            <input
              id={`${formId}-sted`}
              name="stedNavn"
              type="text"
              required
              placeholder="Adresse eller stedsnavn"
              className={inputClass}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${formId}-passord`} className={labelClass}>
              Adminpassord
            </label>
            <input
              id={`${formId}-passord`}
              name="adminPassord"
              type="password"
              required
              minLength={4}
              autoComplete="new-password"
              placeholder="Minst 4 tegn"
              className={inputClass}
            />
            <p className="text-xs text-foreground/50">
              Deles med den som skal ha tilgang til arrangørsiden.
            </p>
          </div>
        </div>
      </div>

      <div className={cardClass}>
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Delarrangementer</h2>
          <button
            type="button"
            onClick={leggTilDelarrangement}
            className="rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-primary"
          >
            + Legg til
          </button>
        </div>

        {delrader.length === 0 ? (
          <p className="mt-3 text-sm text-foreground/50">
            Valgfritt — legg til f.eks. &quot;Innedag&quot; og &quot;Minigolf&quot; hvis
            arrangementet har flere deler.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-4">
            {delrader.map((rad, i) => (
              <li key={rad.key} className="rounded-xl border border-border p-4">
                <div className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <label htmlFor={`${formId}-del-${i}-navn`} className="sr-only">
                      Navn på delarrangement {i + 1}
                    </label>
                    <input
                      id={`${formId}-del-${i}-navn`}
                      name="delarrangementNavn"
                      type="text"
                      required
                      placeholder="Navn, f.eks. Minigolf"
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={() => fjernDelarrangement(rad.key)}
                      aria-label={`Fjern delarrangement ${i + 1}`}
                      className="mt-1 shrink-0 text-sm font-medium text-foreground/40"
                    >
                      Fjern
                    </button>
                  </div>
                  <label htmlFor={`${formId}-del-${i}-tid`} className="sr-only">
                    Tidspunkt for delarrangement {i + 1}
                  </label>
                  <input
                    id={`${formId}-del-${i}-tid`}
                    name="delarrangementTidspunkt"
                    type="datetime-local"
                    className={inputClass}
                  />
                  <label className="flex items-center gap-2 text-sm text-foreground/70">
                    <input
                      type="checkbox"
                      name="delarrangementMiddag"
                      className="h-5 w-5 rounded border-border accent-primary"
                    />
                    Tilbyr middag
                  </label>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={cardClass}>
        <label htmlFor={`${formId}-gjester`} className={labelClass}>
          Gjesteliste
        </label>
        <p className="mt-1 text-xs text-foreground/50">
          Én gjest per linje: <code>Navn, epost</code>
        </p>
        <textarea
          id={`${formId}-gjester`}
          name="gjester"
          rows={6}
          placeholder={"Kari Nordmann, kari@firma.no\nOla Nordmann, ola@firma.no"}
          className={`${inputClass} mt-3 font-mono text-sm`}
        />
      </div>

      <div aria-live="polite">
        {state.error && (
          <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm font-medium text-red-600 dark:text-red-400">
            {state.error}
          </p>
        )}
      </div>

      <SubmitButton>Opprett arrangement</SubmitButton>
    </form>
  );
}
