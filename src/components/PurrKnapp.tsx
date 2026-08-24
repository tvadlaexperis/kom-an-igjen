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
      className="text-left text-[11px] font-medium text-primary transition-colors hover:text-primary-hover disabled:opacity-60"
    >
      {pending ? "Purrer…" : "Purr →"}
    </button>
  );
}

// Ekte, selvstendig purr-knapp direkte i opptellingskortet — ikke lenger en
// scroll-til-lenke ned til SendInvitasjonerKort (bruker: "her må vi ha ekte
// knapp, ikke gå til purr knappen lengre ned på siden"). Gjenbruker samme
// sendInvitasjoner-action som resten av invitasjonsflyten.
export function PurrKnapp({ kortkode, personIds }: { kortkode: string; personIds: string[] }) {
  const [state, action] = useActionState(sendInvitasjoner.bind(null, kortkode), initialState);

  if (state && !state.feilmelding) {
    return <p className="text-[11px] text-foreground/50">Purret ({state.sendt})</p>;
  }

  return (
    <form action={action}>
      {personIds.map((id) => (
        <input key={id} type="hidden" name="personId" value={id} />
      ))}
      <Knapp />
      {state?.feilmelding && <p className="text-[11px] text-red-600 dark:text-red-400">{state.feilmelding}</p>}
    </form>
  );
}
