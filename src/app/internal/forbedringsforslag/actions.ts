"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  forbedringsforslag,
  forbedringsforslagStatus,
  organisasjoner,
  type ForbedringsforslagStatus,
} from "@/db/schema";
import { STANDARD_ORG_SLUG } from "@/lib/orgKonstant";
import { harOrgSesjon } from "@/lib/orgSesjon";

export async function endreForbedringsforslagStatus(id: string, nyStatus: ForbedringsforslagStatus) {
  if (!forbedringsforslagStatus.includes(nyStatus)) {
    throw new Error("Ugyldig status.");
  }

  const orgRader = await db
    .select({ id: organisasjoner.id })
    .from(organisasjoner)
    .where(eq(organisasjoner.slug, STANDARD_ORG_SLUG))
    .limit(1);
  const organisasjon = orgRader[0];
  if (!organisasjon || !(await harOrgSesjon(organisasjon.id))) {
    throw new Error("Ikke tilgang.");
  }

  await db
    .update(forbedringsforslag)
    .set({ status: nyStatus, oppdatert: new Date() })
    .where(eq(forbedringsforslag.id, id));

  revalidatePath("/internal/forbedringsforslag");
  revalidatePath("/internal");
}
