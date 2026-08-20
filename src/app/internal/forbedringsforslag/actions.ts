"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { forbedringsforslag, forbedringsforslagStatus, type ForbedringsforslagStatus } from "@/db/schema";
import { harInternalSesjon } from "@/lib/internalSesjon";

export async function endreForbedringsforslagStatus(id: string, nyStatus: ForbedringsforslagStatus) {
  if (!forbedringsforslagStatus.includes(nyStatus)) {
    throw new Error("Ugyldig status.");
  }
  if (!(await harInternalSesjon())) {
    throw new Error("Ikke tilgang.");
  }

  await db
    .update(forbedringsforslag)
    .set({ status: nyStatus, oppdatert: new Date() })
    .where(eq(forbedringsforslag.id, id));

  revalidatePath("/internal/forbedringsforslag");
  revalidatePath("/internal");
}

export async function endreForbedringsforslagEier(id: string, eier: string | null) {
  if (!(await harInternalSesjon())) {
    throw new Error("Ikke tilgang.");
  }

  await db
    .update(forbedringsforslag)
    .set({ eier, oppdatert: new Date() })
    .where(eq(forbedringsforslag.id, id));

  revalidatePath("/internal/forbedringsforslag");
  revalidatePath("/internal");
}
