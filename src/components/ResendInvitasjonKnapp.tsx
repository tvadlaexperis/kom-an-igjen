"use client";

import { useState, useTransition } from "react";
import { sendEnkeltInvitasjon } from "@/app/(app)/a/[kortkode]/actions";
import { HoverLabel } from "@/components/HoverLabel";
import { IconCheck, IconMail } from "@/components/icons";

export function ResendInvitasjonKnapp({
  kortkode,
  personId,
  harSvart,
  farge = "text-primary",
}: {
  kortkode: string;
  personId: string;
  harSvart: boolean;
  /** Tailwind tekstfarge-klasse, matcher radens svar-status-tema (positiv/advarsel/negativ). */
  farge?: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [resultat, setResultat] = useState<"ok" | "feil" | null>(null);

  const uforandretTittel = harSvart ? "Send invitasjonslenke på nytt" : "Purr — har ikke svart ennå";
  const tittel = resultat === "ok" ? "Sendt!" : resultat === "feil" ? "Kunne ikke sende" : uforandretTittel;
  const kleur = resultat === "ok" ? "text-positiv" : resultat === "feil" ? "text-negativ" : farge;

  return (
    <HoverLabel tekst={tittel} align="end">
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
        aria-label={tittel}
        className={`glass-30 flex h-8 w-8 shrink-0 items-center justify-center rounded-full outline-none transition-colors hover:bg-primary-hover/15 hover:text-primary active:bg-primary-hover/25 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 ${kleur}`}
      >
        {resultat === "ok" ? <IconCheck className="h-4 w-4" /> : <IconMail className="h-4 w-4" />}
      </button>
    </HoverLabel>
  );
}
