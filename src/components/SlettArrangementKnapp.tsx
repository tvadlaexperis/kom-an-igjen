"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { slettArrangement, type SlettArrangementState } from "@/app/(app)/a/[kortkode]/redigerActions";

const initialState: SlettArrangementState = {};

function SlettKnapp() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="h-11 w-full rounded-full bg-negativ/10 px-6 text-sm font-medium text-negativ outline-none transition-colors hover:bg-negativ/15 active:bg-negativ/20 focus-visible:outline-2 focus-visible:outline-negativ disabled:opacity-60"
    >
      {pending ? "Sletter…" : "Slett arrangement"}
    </button>
  );
}

export function SlettArrangementKnapp({ arrangementId, tittel }: { arrangementId: string; tittel: string }) {
  const [state, formAction] = useActionState(slettArrangement.bind(null, arrangementId), initialState);

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (
          !window.confirm(
            `Slette «${tittel}» permanent? Dette fjerner også svar, program og gjestestatus for dette arrangementet.`,
          )
        ) {
          e.preventDefault();
        }
      }}
      className="flex flex-col gap-2 border-t border-border pt-4"
    >
      {state.error && (
        <p className="rounded-xl bg-negativ/10 px-4 py-3 text-sm font-medium text-negativ">{state.error}</p>
      )}
      <SlettKnapp />
    </form>
  );
}
