"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { personer } from "@/db/schema";
import { harInternalSesjon } from "@/lib/internalSesjon";

// Håndhever ingenting ennå (se validated-roaming-falcon.md Del 6) — flagget lagres
// og vises, men ingen handling (slett arrangement, send invitasjoner, ...) sjekker
// det ennå. Samme instant-lagring-mønster som org-siden sin AdminVelger
// (MedlemsListe.tsx), men på tvers av alle organisasjoner og gatet på
// internal-sesjon (@no.experis.com) i stedet for org-sesjon.
export async function settPersonAdminInternal(personId: string, erAdmin: boolean): Promise<void> {
  if (!(await harInternalSesjon())) {
    throw new Error("Ikke tilgang.");
  }

  await db.update(personer).set({ erAdmin }).where(eq(personer.id, personId));
  revalidatePath("/internal/personer");
}
