"use client";

import { useActionState } from "react";
import { lagrePresseInnhold, type PresseState } from "@/app/internal/om-oss/actions";
import { SubmitButton } from "@/components/SubmitButton";

const initialState: PresseState = {};

export function PresseEditor({ innhold }: { innhold: string }) {
  const [state, formAction] = useActionState(lagrePresseInnhold, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <label htmlFor="tekst" className="text-sm font-medium text-foreground/80">
        Innhold på /om-oss
      </label>
      <textarea
        id="tekst"
        name="tekst"
        required
        defaultValue={innhold}
        rows={20}
        className="w-full rounded-2xl bg-surface px-4 py-3 text-sm leading-relaxed text-foreground placeholder:text-foreground/40"
      />
      <div aria-live="polite">
        {state.feil && <p className="text-sm font-medium text-red-600 dark:text-red-400">{state.feil}</p>}
        {state.melding && <p className="text-sm font-medium text-primary">{state.melding}</p>}
      </div>
      <div className="flex justify-end">
        <SubmitButton pendingText="Lagrer…">Lagre</SubmitButton>
      </div>
    </form>
  );
}
