"use client";

import { useState } from "react";
import type { UtkastData } from "@/app/(app)/[orgSlug]/opprett/chatActions";
import { EventChat } from "@/components/EventChat";
import { OpprettForm } from "@/components/OpprettForm";

export function OpprettMedChat({
  organisasjonId,
  orgSlug,
  seedTekst,
  forslagId,
  grupper,
  medlemmer,
  sidepanel,
}: {
  organisasjonId: string;
  orgSlug: string;
  seedTekst?: string;
  forslagId?: string;
  grupper?: { id: string; navn: string }[];
  medlemmer?: { id: string; navn: string; harEpost: boolean; gruppeId: string | null }[];
  sidepanel?: React.ReactNode;
}) {
  const [utkast, setUtkast] = useState<UtkastData | undefined>(undefined);
  const [versjon, setVersjon] = useState(0);

  return (
    <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[1fr_380px]">
      {/* DOM-rekkefølge holder chat/forslag øverst på mobil (skjermlesere leser i denne rekkefølgen);
          md:order-* bytter kun VISUELL plassering til høyre kolonne på desktop. */}
      <div className="flex flex-col gap-6 md:order-2">
        <EventChat
          organisasjonId={organisasjonId}
          orgSlug={orgSlug}
          seedTekst={seedTekst}
          onUtkast={(nyttUtkast) => {
            setUtkast(nyttUtkast);
            setVersjon((v) => v + 1);
          }}
        />
        {sidepanel && <div className="hidden md:block">{sidepanel}</div>}
      </div>
      <OpprettForm
        key={versjon}
        organisasjonId={organisasjonId}
        defaultVerdier={utkast}
        forslagId={forslagId}
        grupper={grupper}
        medlemmer={medlemmer}
        className="md:order-1"
      />
    </div>
  );
}
