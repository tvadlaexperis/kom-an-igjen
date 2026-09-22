"use client";

import { useId, useState, useTransition } from "react";
import { settPersonAdminInternal } from "@/app/internal/personer/actions";

// Instant-lagring, speiler AdminVelger i MedlemsListe.tsx (org-siden sin
// egen versjon av samme bryter) — se kommentaren i actions.ts for hvorfor
// dette er en trygg, håndhevelsesløs bryter å vise fritt frem ennå.
export function PersonAdminToggle({ personId, erAdmin: erAdminOpprinnelig }: { personId: string; erAdmin: boolean }) {
  const id = useId();
  const [erAdmin, setErAdmin] = useState(erAdminOpprinnelig);
  const [, startTransition] = useTransition();

  function veksle() {
    const neste = !erAdmin;
    setErAdmin(neste);
    startTransition(() => settPersonAdminInternal(personId, neste));
  }

  return (
    <label htmlFor={id} className="flex items-center gap-2 text-sm font-medium text-foreground/80">
      <input
        id={id}
        type="checkbox"
        checked={erAdmin}
        onChange={veksle}
        className="h-4 w-4 rounded border-border text-primary focus-visible:outline-2 focus-visible:outline-primary"
      />
      Admin
    </label>
  );
}
