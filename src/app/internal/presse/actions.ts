"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { presseInnhold } from "@/db/schema";
import { PRESSE_ID } from "@/lib/presseInnhold";
import { harInternalSesjon } from "@/lib/internalSesjon";

export type PresseState = { melding?: string; feil?: string };

export async function lagrePresseInnhold(
  _prevState: PresseState,
  formData: FormData,
): Promise<PresseState> {
  if (!(await harInternalSesjon())) return { feil: "Ikke tilgang." };

  const tekst = String(formData.get("tekst") ?? "").trim();
  if (!tekst) return { feil: "Teksten kan ikke være tom." };

  await db
    .insert(presseInnhold)
    .values({ id: PRESSE_ID, tekst, oppdatert: new Date() })
    .onConflictDoUpdate({ target: presseInnhold.id, set: { tekst, oppdatert: new Date() } });

  revalidatePath("/presse");
  revalidatePath("/internal/presse");
  return { melding: "Presseinnhold lagret." };
}
