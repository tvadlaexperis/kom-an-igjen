"use client";

import { useState } from "react";
import type { UtkastData } from "@/app/[orgSlug]/opprett/chatActions";
import { EventChat } from "@/components/EventChat";
import { OpprettForm } from "@/components/OpprettForm";

export function OpprettMedChat({
  organisasjonId,
  orgSlug,
}: {
  organisasjonId: string;
  orgSlug: string;
}) {
  const [utkast, setUtkast] = useState<UtkastData | undefined>(undefined);
  const [versjon, setVersjon] = useState(0);

  return (
    <div className="flex flex-col gap-6">
      <EventChat
        organisasjonId={organisasjonId}
        orgSlug={orgSlug}
        onUtkast={(nyttUtkast) => {
          setUtkast(nyttUtkast);
          setVersjon((v) => v + 1);
        }}
      />
      <OpprettForm key={versjon} organisasjonId={organisasjonId} defaultVerdier={utkast} />
    </div>
  );
}
