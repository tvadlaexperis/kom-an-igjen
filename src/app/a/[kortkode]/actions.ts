"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { arrangementer, personer } from "@/db/schema";
import { harOrgSesjon } from "@/lib/orgSesjon";

export async function godkjennPerson(kortkode: string, personId: string) {
  const rader = await db
    .select({ organisasjonId: arrangementer.organisasjonId })
    .from(arrangementer)
    .where(eq(arrangementer.kortkode, kortkode))
    .limit(1);
  const arrangement = rader[0];
  if (!arrangement || !(await harOrgSesjon(arrangement.organisasjonId))) {
    throw new Error("Ikke tilgang.");
  }

  await db.update(personer).set({ verified: true }).where(eq(personer.id, personId));
  revalidatePath(`/a/${kortkode}`);
}
