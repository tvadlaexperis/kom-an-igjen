"use client";

import { useActionState, useId, useState } from "react";
import { opprettArrangement, type OpprettArrangementState } from "@/app/opprett/actions";
import { DateTimeField } from "@/components/DateTimeField";
import { SubmitButton } from "@/components/SubmitButton";

const inputClass =
  "w-full rounded-xl bg-background px-4 py-3 text-base text-foreground placeholder:text-foreground/40";
const labelClass = "text-sm font-medium text-foreground/80";
const cardClass = "rounded-2xl bg-surface p-5";

type DelRad = { key: string };

const initialState: OpprettArrangementState = {};

export function OpprettForm() {
  const [state, formAction] = useActionState(opprettArrangement, initialState);
  const [delrader, setDelrader] = useState<DelRad[]>([]);
  const formId = useId();

  function leggTilDelarrangement() {
    setDelrader((rader) => [...rader, { key: `${Date.now()}-${rader.length}` }]);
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <DateTimeField name="tidspunkt" label="Starter" required />
            <DateTimeField name="sluttTidspunkt" label="Slutter (valgfritt)" />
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
            Valgfritt — legg til f.eks. &quot;Minigolf&quot; eller &quot;Middag&quot; som egne
            delarrangementer hvis de har eget tidspunkt eller sted. Middag er ikke en
            avkrysning — den legges til på samme måte som Minigolf.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-4">
            {delrader.map((rad, i) => (
              <li key={rad.key} className="rounded-xl bg-background p-4">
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
                      placeholder="Navn, f.eks. Minigolf eller Middag"
                      className={`${inputClass} bg-surface`}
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

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <DateTimeField
                      name="delarrangementTidspunkt"
                      label="Starter"
                      required
                      bg="bg-surface"
                    />
                    <DateTimeField
                      name="delarrangementSluttTidspunkt"
                      label="Slutter (valgfritt)"
                      bg="bg-surface"
                    />
                  </div>

                  <label htmlFor={`${formId}-del-${i}-sted`} className="sr-only">
                    Sted for delarrangement {i + 1}
                  </label>
                  <input
                    id={`${formId}-del-${i}-sted`}
                    name="delarrangementSted"
                    type="text"
                    placeholder="Sted (valgfritt — arver hovedarrangementets hvis tomt)"
                    className={`${inputClass} bg-surface`}
                  />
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
          Ett navn per linje. E-post er valgfritt her — gjesten fyller inn resten selv når de
          svarer: <code>Navn</code> eller <code>Navn, epost</code>
        </p>
        <textarea
          id={`${formId}-gjester`}
          name="gjester"
          rows={6}
          placeholder={"Kari Nordmann\nOla Nordmann, ola@firma.no"}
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
