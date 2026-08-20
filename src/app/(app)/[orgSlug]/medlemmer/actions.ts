"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { organisasjoner, personer } from "@/db/schema";
import { harOrgSesjon } from "@/lib/orgSesjon";
import { nyId } from "@/lib/id";

export type MedlemState = { error?: string };

const DUPLIKAT_EPOST_FEIL = "Et annet medlem har allerede denne e-posten.";

async function finnGodkjentOrganisasjon(orgSlug: string) {
  const rader = await db
    .select({ id: organisasjoner.id })
    .from(organisasjoner)
    .where(eq(organisasjoner.slug, orgSlug))
    .limit(1);
  const organisasjon = rader[0];
  if (!organisasjon) return null;
  return (await harOrgSesjon(organisasjon.id)) ? organisasjon : null;
}

function normaliser(verdi: FormDataEntryValue | null): string | null {
  const trimmet = String(verdi ?? "").trim();
  return trimmet === "" ? null : trimmet;
}

function erDuplikatEpostFeil(err: unknown): boolean {
  return err instanceof Error && err.message.includes("UNIQUE constraint");
}

export async function leggTilMedlem(
  orgSlug: string,
  _prevState: MedlemState,
  formData: FormData,
): Promise<MedlemState> {
  const navn = normaliser(formData.get("navn"));
  const epost = normaliser(formData.get("epost"));
  const telefon = normaliser(formData.get("telefon"));
  if (!navn) return { error: "Navn er påkrevd." };

  const organisasjon = await finnGodkjentOrganisasjon(orgSlug);
  if (!organisasjon) return { error: "Ikke innlogget." };

  if (epost) {
    const finnes = await db
      .select({ id: personer.id })
      .from(personer)
      .where(and(eq(personer.organisasjonId, organisasjon.id), eq(personer.epost, epost)))
      .limit(1);
    if (finnes[0]) return { error: DUPLIKAT_EPOST_FEIL };
  }

  try {
    await db.insert(personer).values({ id: nyId(), organisasjonId: organisasjon.id, navn, epost, telefon });
  } catch (err) {
    if (erDuplikatEpostFeil(err)) return { error: DUPLIKAT_EPOST_FEIL };
    throw err;
  }

  revalidatePath(`/${orgSlug}/medlemmer`);
  return {};
}

export async function oppdaterMedlem(
  orgSlug: string,
  personId: string,
  _prevState: MedlemState,
  formData: FormData,
): Promise<MedlemState> {
  const navn = normaliser(formData.get("navn"));
  const epost = normaliser(formData.get("epost"));
  const telefon = normaliser(formData.get("telefon"));
  if (!navn) return { error: "Navn er påkrevd." };

  const organisasjon = await finnGodkjentOrganisasjon(orgSlug);
  if (!organisasjon) return { error: "Ikke innlogget." };

  const personRader = await db
    .select({ organisasjonId: personer.organisasjonId })
    .from(personer)
    .where(eq(personer.id, personId))
    .limit(1);
  const person = personRader[0];
  if (!person || person.organisasjonId !== organisasjon.id) return { error: "Fant ikke medlemmet." };

  if (epost) {
    const finnes = await db
      .select({ id: personer.id })
      .from(personer)
      .where(
        and(eq(personer.organisasjonId, organisasjon.id), eq(personer.epost, epost), ne(personer.id, personId)),
      )
      .limit(1);
    if (finnes[0]) return { error: DUPLIKAT_EPOST_FEIL };
  }

  try {
    await db
      .update(personer)
      .set({ navn, epost, telefon, sistOppdatert: new Date() })
      .where(eq(personer.id, personId));
  } catch (err) {
    if (erDuplikatEpostFeil(err)) return { error: DUPLIKAT_EPOST_FEIL };
    throw err;
  }

  revalidatePath(`/${orgSlug}/medlemmer`);
  return {};
}

export async function slettMedlem(orgSlug: string, personId: string): Promise<void> {
  const organisasjon = await finnGodkjentOrganisasjon(orgSlug);
  if (!organisasjon) return;

  const personRader = await db
    .select({ organisasjonId: personer.organisasjonId })
    .from(personer)
    .where(eq(personer.id, personId))
    .limit(1);
  const person = personRader[0];
  if (!person || person.organisasjonId !== organisasjon.id) return;

  await db.delete(personer).where(eq(personer.id, personId));
  revalidatePath(`/${orgSlug}/medlemmer`);
}
