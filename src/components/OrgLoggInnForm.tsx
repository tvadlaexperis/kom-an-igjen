"use client";

import { useActionState, useId } from "react";
import { loggInnOrganisasjon, type LoggInnState } from "@/app/(app)/[orgSlug]/actions";
import { SubmitButton } from "@/components/SubmitButton";

const initialState: LoggInnState = {};

export function OrgLoggInnForm({
  orgSlug,
  orgNavn,
  neste,
}: {
  orgSlug: string;
  orgNavn: string;
  neste?: string;
}) {
  const [state, formAction] = useActionState(loggInnOrganisasjon.bind(null, orgSlug), initialState);
  const id = useId();

  return (
    <div className="rounded-2xl bg-surface p-5">
      <h1 className="text-lg font-semibold tracking-tight">{orgNavn}</h1>
      <p className="mt-1 text-sm text-foreground/60">
        Logg inn med adminpassordet for å se kommende arrangementer og gjester.
      </p>
      <form action={formAction} className="mt-5 flex flex-col gap-4">
        {neste && <input type="hidden" name="neste" value={neste} />}
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-passord`} className="text-sm font-medium text-foreground/80">
            Adminpassord
          </label>
          <input
            id={`${id}-passord`}
            name="passord"
            type="password"
            required
            autoComplete="current-password"
            autoFocus
            className="w-full rounded-xl bg-background px-4 py-3 text-base text-foreground placeholder:text-foreground/40"
          />
        </div>
        <div aria-live="polite">
          {state.error && (
            <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm font-medium text-red-600 dark:text-red-400">
              {state.error}
            </p>
          )}
        </div>
        <SubmitButton pendingText="Logger inn…">Logg inn</SubmitButton>
      </form>
    </div>
  );
}
