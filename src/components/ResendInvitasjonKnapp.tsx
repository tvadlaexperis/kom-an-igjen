"use client";

import { useState, useTransition } from "react";
import { sendEnkeltInvitasjon } from "@/app/(app)/a/[kortkode]/actions";
import { IconCheck, IconSend } from "@/components/icons";

export function ResendInvitasjonKnapp({ kortkode, personId }: { kortkode: string; personId: string }) {
  const [isPending, startTransition] = useTransition();
  const [resultat, setResultat] = useState<"ok" | "feil" | null>(null);

  return (
    <button
      type="button"
      onClick={() => {
        setResultat(null);
        startTransition(async () => {
          const { ok } = await sendEnkeltInvitasjon(kortkode, personId);
          setResultat(ok ? "ok" : "feil");
        });
      }}
      disabled={isPending}
      aria-label="Send invitasjonslenke på nytt"
      title={resultat === "ok" ? "Sendt!" : resultat === "feil" ? "Kunne ikke sende" : "Send invitasjonslenke på nytt"}
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-foreground/40 outline-none transition-colors hover:bg-primary-hover/15 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
    >
      {resultat === "ok" ? (
        <IconCheck className="h-4 w-4 text-primary" />
      ) : (
        <IconSend className="h-4 w-4" />
      )}
    </button>
  );
}
