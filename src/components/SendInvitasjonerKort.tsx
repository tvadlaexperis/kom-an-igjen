"use client";

import { useActionState, useState } from "react";
import { sendInvitasjoner, type SendInvitasjonerState } from "@/app/(app)/a/[kortkode]/actions";
import { IconSend } from "@/components/icons";
import { SubmitButton } from "@/components/SubmitButton";

type Medlem = { id: string; navn: string; epost: string | null };

const initialState: SendInvitasjonerState = null;

export function SendInvitasjonerKort({ kortkode, medlemmer }: { kortkode: string; medlemmer: Medlem[] }) {
  const [state, formAction] = useActionState(sendInvitasjoner.bind(null, kortkode), initialState);
  const medEpost = medlemmer.filter((m) => m.epost);
  const utenEpost = medlemmer.filter((m) => !m.epost);
  const [valgte, setValgte] = useState<Set<string>>(() => new Set(medEpost.map((m) => m.id)));

  function veksle(id: string) {
    setValgte((forrige) => {
      const neste = new Set(forrige);
      if (neste.has(id)) neste.delete(id);
      else neste.add(id);
      return neste;
    });
  }

  return (
    <div className="flex flex-col gap-2 border-t border-background pt-5">
      <h3 className="text-sm font-medium text-foreground/80">Send personlig invitasjon på e-post</h3>
      {medEpost.length === 0 ? (
        <p className="text-sm text-foreground/50">
          Ingen medlemmer har registrert e-post ennå — legg til e-post på{" "}
          <span className="font-medium">Medlemmer</span>-siden først.
        </p>
      ) : (
        <form action={formAction} className="flex flex-col gap-3">
          <ul className="flex flex-col gap-1.5">
            {medEpost.map((m) => (
              <li key={m.id}>
                <label className="flex items-center gap-3 rounded-xl bg-background px-4 py-2.5">
                  <input
                    type="checkbox"
                    name="personId"
                    value={m.id}
                    checked={valgte.has(m.id)}
                    onChange={() => veksle(m.id)}
                    className="h-4 w-4 shrink-0 accent-primary"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{m.navn}</span>
                    <span className="block truncate text-sm text-foreground/60">{m.epost}</span>
                  </span>
                </label>
              </li>
            ))}
            {utenEpost.map((m) => (
              <li key={m.id}>
                <span className="flex items-center justify-between gap-3 rounded-xl bg-background px-4 py-2.5 opacity-50">
                  <span className="font-medium">{m.navn}</span>
                  <span className="text-xs font-medium text-amber-600 dark:text-amber-400">Mangler e-post</span>
                </span>
              </li>
            ))}
          </ul>

          <div aria-live="polite">
            {state?.feilmelding && (
              <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm font-medium text-red-600 dark:text-red-400">
                {state.feilmelding}
              </p>
            )}
            {state && !state.feilmelding && (
              <p className="rounded-xl bg-primary/10 px-4 py-3 text-sm font-medium text-primary">
                {state.sendt} sendt{state.feilet > 0 ? `, ${state.feilet} feilet` : ""}.
              </p>
            )}
          </div>

          <SubmitButton pendingText="Sender…">
            <span className="inline-flex items-center gap-2">
              <IconSend className="h-4 w-4" />
              Send invitasjoner ({valgte.size})
            </span>
          </SubmitButton>
        </form>
      )}
    </div>
  );
}
