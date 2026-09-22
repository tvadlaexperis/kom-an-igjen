"use client";

import { useActionState, useId, useState } from "react";
import { sendForbedringsforslag, type SendForbedringsforslagState } from "@/app/(app)/tilbakemelding/actions";
import { IconCheck, IconSend } from "@/components/icons";
import { SubmitButton } from "@/components/SubmitButton";

const initialState: SendForbedringsforslagState = {};

export function ForbedringsforslagForm() {
  const [state, formAction] = useActionState(sendForbedringsforslag, initialState);
  const id = useId();
  const [tekst, setTekst] = useState("");

  if (state.success) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center gap-3 rounded-2xl bg-surface p-8 text-center"
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <IconCheck className="h-6 w-6 text-primary" />
        </span>
        <p className="text-base font-medium">Takk for forslaget!</p>
        <p className="text-sm text-foreground/60">Vi tar en kikk på det.</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4 rounded-2xl bg-surface p-5">
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-tekst`} className="text-sm font-medium text-foreground/80">
          Hva vil du forbedre ved Kom´an?
        </label>
        <textarea
          id={`${id}-tekst`}
          name="forslag"
          required
          rows={4}
          value={tekst}
          onChange={(e) => setTekst(e.target.value)}
          placeholder="F.eks. bedre datovisning, raskere chatbot …"
          className="w-full resize-none rounded-xl bg-background px-4 py-3 text-base text-foreground placeholder:text-foreground/40"
        />
      </div>

      <div aria-live="polite">
        {state.error && (
          <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm font-medium text-red-600 dark:text-red-400">
            {state.error}
          </p>
        )}
      </div>

      <SubmitButton pendingText="Sender…">
        <span className="inline-flex items-center gap-2">
          <IconSend className="h-4 w-4" />
          Send forslag
        </span>
      </SubmitButton>
    </form>
  );
}
