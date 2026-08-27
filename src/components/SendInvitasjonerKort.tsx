"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { sendInvitasjoner, type SendInvitasjonerState } from "@/app/(app)/a/[kortkode]/actions";
import { IconBell, IconSend } from "@/components/icons";

type Medlem = { id: string; navn: string; epost: string | null };

const initialState: SendInvitasjonerState = null;

function HandlingKnapp({
  pendingText,
  tittel,
  children,
}: {
  pendingText: string;
  tittel: string;
  children: React.ReactNode;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      title={pending ? pendingText : tittel}
      className="glass-primary inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80 disabled:opacity-60"
    >
      <IconSend className="h-4 w-4" />
      {pending ? pendingText : children}
    </button>
  );
}

function PurrKnapp({
  pendingText,
  tittel,
  children,
}: {
  pendingText: string;
  tittel: string;
  children: React.ReactNode;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      title={pending ? pendingText : tittel}
      className="glass-30 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary/10 px-5 text-sm font-medium text-primary transition-colors hover:bg-primary/20 active:opacity-80 disabled:opacity-60"
    >
      <IconBell className="h-4 w-4" />
      {pending ? pendingText : children}
    </button>
  );
}

function Resultat({ state }: { state: SendInvitasjonerState }) {
  if (!state) return null;
  if (state.feilmelding) {
    return <p className="text-sm font-medium text-red-600 dark:text-red-400">{state.feilmelding}</p>;
  }
  return (
    <p className="text-sm text-foreground/60">
      {state.sendt} sendt{state.feilet > 0 ? `, ${state.feilet} feilet` : ""}.
    </p>
  );
}

export function SendInvitasjonerKort({
  kortkode,
  medlemmer,
  purrMottakerIds = [],
}: {
  kortkode: string;
  medlemmer: Medlem[];
  purrMottakerIds?: string[];
}) {
  const medEpost = medlemmer.filter((m) => m.epost);

  const [alleState, alleAction] = useActionState(sendInvitasjoner.bind(null, kortkode), initialState);
  const [purrState, purrAction] = useActionState(sendInvitasjoner.bind(null, kortkode), initialState);

  if (medEpost.length === 0) {
    return (
      <div className="flex flex-col gap-2 border-t border-background pt-5">
        <h3 className="text-sm font-medium text-foreground/80">Send personlig invitasjon på e-post</h3>
        <p className="text-sm text-foreground/50">
          Ingen medlemmer har registrert e-post ennå — legg til e-post på{" "}
          <span className="font-medium">Medlemmer</span>-siden først.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 border-t border-background pt-5">
      <h3 className="text-sm font-medium text-foreground/80">Send personlig invitasjon på e-post</h3>
      <div className="flex flex-wrap gap-3">
        <form action={alleAction}>
          {medEpost.map((m) => (
            <input key={m.id} type="hidden" name="personId" value={m.id} />
          ))}
          <HandlingKnapp pendingText="Sender…" tittel="Send invitasjonslenke til alle med registrert e-post">
            Send til alle ({medEpost.length})
          </HandlingKnapp>
        </form>
        {purrMottakerIds.length > 0 && (
          <form action={purrAction}>
            {purrMottakerIds.map((id) => (
              <input key={id} type="hidden" name="personId" value={id} />
            ))}
            <PurrKnapp pendingText="Purrer…" tittel="Send påminnelse på e-post til alle som ikke har svart ennå">
              Purr ({purrMottakerIds.length})
            </PurrKnapp>
          </form>
        )}
      </div>
      <div aria-live="polite" className="flex flex-col gap-1">
        <Resultat state={alleState} />
        {purrState && (
          <p
            className={
              purrState.feilmelding
                ? "text-sm font-medium text-red-600 dark:text-red-400"
                : "text-sm text-foreground/60"
            }
          >
            {purrState.feilmelding ?? `Purret (${purrState.sendt})${purrState.feilet > 0 ? `, ${purrState.feilet} feilet` : ""}.`}
          </p>
        )}
      </div>
    </div>
  );
}
