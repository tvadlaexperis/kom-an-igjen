"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { aktivitetsforslag, organisasjoner } from "@/db/schema";
import { harOrgSesjon } from "@/lib/orgSesjon";

export async function slettAktivitetsforslag(orgSlug: string, forslagId: string): Promise<void> {
  const orgRader = await db
    .select({ id: organisasjoner.id })
    .from(organisasjoner)
    .where(eq(organisasjoner.slug, orgSlug))
    .limit(1);
  const organisasjon = orgRader[0];
  if (!organisasjon) return;

  const innlogget = await harOrgSesjon(organisasjon.id);
  if (!innlogget) return;

  const forslagRader = await db
    .select({ organisasjonId: aktivitetsforslag.organisasjonId })
    .from(aktivitetsforslag)
    .where(eq(aktivitetsforslag.id, forslagId))
    .limit(1);
  const forslag = forslagRader[0];
  if (!forslag || forslag.organisasjonId !== organisasjon.id) return;

  await db.delete(aktivitetsforslag).where(eq(aktivitetsforslag.id, forslagId));
  revalidatePath(`/${orgSlug}/forslag-oversikt`);
  revalidatePath(`/${orgSlug}`);
}
