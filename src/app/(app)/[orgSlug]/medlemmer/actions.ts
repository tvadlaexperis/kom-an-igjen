"use server";

import { and, eq, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { grupper, organisasjoner, personGrupper, personer } from "@/db/schema";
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

export type GruppeState = { error?: string };

export async function leggTilGruppe(
  orgSlug: string,
  _prevState: GruppeState,
  formData: FormData,
): Promise<GruppeState> {
  const navn = normaliser(formData.get("navn"));
  if (!navn) return { error: "Navn er påkrevd." };

  const organisasjon = await finnGodkjentOrganisasjon(orgSlug);
  if (!organisasjon) return { error: "Ikke innlogget." };

  await db.insert(grupper).values({ id: nyId(), organisasjonId: organisasjon.id, navn });

  revalidatePath(`/${orgSlug}/medlemmer`);
  return {};
}

export async function oppdaterGruppe(
  orgSlug: string,
  gruppeId: string,
  _prevState: GruppeState,
  formData: FormData,
): Promise<GruppeState> {
  const navn = normaliser(formData.get("navn"));
  if (!navn) return { error: "Navn er påkrevd." };

  const organisasjon = await finnGodkjentOrganisasjon(orgSlug);
  if (!organisasjon) return { error: "Ikke innlogget." };

  const gruppeRader = await db
    .select({ organisasjonId: grupper.organisasjonId })
    .from(grupper)
    .where(eq(grupper.id, gruppeId))
    .limit(1);
  const gruppe = gruppeRader[0];
  if (!gruppe || gruppe.organisasjonId !== organisasjon.id) return { error: "Fant ikke gruppen." };

  await db.update(grupper).set({ navn }).where(eq(grupper.id, gruppeId));

  revalidatePath(`/${orgSlug}/medlemmer`);
  return {};
}

export async function slettGruppe(orgSlug: string, gruppeId: string): Promise<void> {
  const organisasjon = await finnGodkjentOrganisasjon(orgSlug);
  if (!organisasjon) return;

  const gruppeRader = await db
    .select({ organisasjonId: grupper.organisasjonId })
    .from(grupper)
    .where(eq(grupper.id, gruppeId))
    .limit(1);
  const gruppe = gruppeRader[0];
  if (!gruppe || gruppe.organisasjonId !== organisasjon.id) return;

  await db.delete(grupper).where(eq(grupper.id, gruppeId));
  revalidatePath(`/${orgSlug}/medlemmer`);
}

export async function settPersonGrupper(orgSlug: string, personId: string, gruppeIder: string[]): Promise<void> {
  const organisasjon = await finnGodkjentOrganisasjon(orgSlug);
  if (!organisasjon) return;

  const personRader = await db
    .select({ organisasjonId: personer.organisasjonId })
    .from(personer)
    .where(eq(personer.id, personId))
    .limit(1);
  const person = personRader[0];
  if (!person || person.organisasjonId !== organisasjon.id) return;

  // Kun grupper som faktisk tilhører denne organisasjonen kan tildeles — hindrer
  // at noen sender inn en gruppeId fra en annen org via formData.
  const gyldigeGrupper =
    gruppeIder.length === 0
      ? []
      : await db
          .select({ id: grupper.id })
          .from(grupper)
          .where(and(eq(grupper.organisasjonId, organisasjon.id), inArray(grupper.id, gruppeIder)));
  const gyldigeIder = gyldigeGrupper.map((g) => g.id);

  await db.delete(personGrupper).where(eq(personGrupper.personId, personId));
  if (gyldigeIder.length > 0) {
    await db
      .insert(personGrupper)
      .values(gyldigeIder.map((gruppeId) => ({ id: nyId(), personId, gruppeId })));
  }

  revalidatePath(`/${orgSlug}/medlemmer`);
}
