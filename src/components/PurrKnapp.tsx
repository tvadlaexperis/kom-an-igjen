"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { sendInvitasjoner, type SendInvitasjonerState } from "@/app/(app)/a/[kortkode]/actions";

const initialState: SendInvitasjonerState = null;

function Knapp() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      title={pending ? "Purrer…" : "Send påminnelse på e-post til alle som ikke har svart ennå"}
      className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/15 active:bg-primary/20 disabled:opacity-60"
    >
      {pending ? "Purrer…" : "Purr"}
    </button>
  );
}

// Ekte, selvstendig purr-knapp direkte i gjeste-seksjonens header — ikke gjemt
// inne i "Har ikke svart"-fanen (bruker: "purr knappen må være synlig hele
// tiden"), siden GjesteFilterListe kun rendrer den aktive fanens innhold og
// "Alle" er default-fanen. Gjenbruker samme sendInvitasjoner-action som
// resten av invitasjonsflyten.
export function PurrKnapp({ kortkode, personIds }: { kortkode: string; personIds: string[] }) {
  const [state, action] = useActionState(sendInvitasjoner.bind(null, kortkode), initialState);

  if (state && !state.feilmelding) {
    return <p className="shrink-0 text-xs font-medium text-foreground/50">Purret ({state.sendt})</p>;
  }

  return (
    <form action={action} className="shrink-0">
      {personIds.map((id) => (
        <input key={id} type="hidden" name="personId" value={id} />
      ))}
      <Knapp />
      {state?.feilmelding && (
        <p className="mt-1 text-xs text-red-600 dark:text-red-400">{state.feilmelding}</p>
      )}
    </form>
  );
}
