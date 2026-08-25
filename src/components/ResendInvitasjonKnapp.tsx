"use client";

import { useState, useTransition } from "react";
import { sendEnkeltInvitasjon } from "@/app/(app)/a/[kortkode]/actions";
import { IconCheck, IconSend } from "@/components/icons";

export function ResendInvitasjonKnapp({
  kortkode,
  personId,
  harSvart,
}: {
  kortkode: string;
  personId: string;
  harSvart: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [resultat, setResultat] = useState<"ok" | "feil" | null>(null);

  const uforandretTittel = harSvart ? "Send invitasjonslenke på nytt" : "Purr — har ikke svart ennå";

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
      aria-label={uforandretTittel}
      title={resultat === "ok" ? "Sendt!" : resultat === "feil" ? "Kunne ikke sende" : uforandretTittel}
      className={`glass-30 flex h-8 w-8 shrink-0 items-center justify-center rounded-full outline-none transition-colors hover:bg-primary-hover/15 hover:text-primary active:bg-primary-hover/25 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 ${
        !harSvart && resultat !== "ok" ? "text-primary" : "text-foreground/40"
      }`}
    >
      {resultat === "ok" ? (
        <IconCheck className="h-4 w-4 text-primary" />
      ) : (
        <IconSend className="h-4 w-4" />
      )}
    </button>
  );
}
