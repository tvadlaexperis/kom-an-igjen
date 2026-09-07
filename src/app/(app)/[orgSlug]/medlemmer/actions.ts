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
  const innsendteGruppeIder = formData.getAll("gruppeId").map(String);
  if (!navn) return { error: "Navn er påkrevd." };

  const organisasjon = await finnGodkjentOrganisasjon(orgSlug);
  if (!organisasjon) return { error: "Ikke innlogget." };

  // Alle medlemmer må ha minst én gruppe (så lenge organisasjonen faktisk har
  // grupper å velge blant) — uten dette forsvinner medlemmet stille fra
  // gruppeavgrensede arrangementer, se hentInvitertRoster.
  const orgGrupper = await db
    .select({ id: grupper.id })
    .from(grupper)
    .where(eq(grupper.organisasjonId, organisasjon.id));
  const gyldigeGruppeIder = orgGrupper.map((g) => g.id).filter((id) => innsendteGruppeIder.includes(id));
  if (orgGrupper.length > 0 && gyldigeGruppeIder.length === 0) {
    return { error: "Velg minst én gruppe." };
  }

  if (epost) {
    const finnes = await db
      .select({ id: personer.id })
      .from(personer)
      .where(and(eq(personer.organisasjonId, organisasjon.id), eq(personer.epost, epost)))
      .limit(1);
    if (finnes[0]) return { error: DUPLIKAT_EPOST_FEIL };
  }

  const nyPersonId = nyId();
  try {
    await db.insert(personer).values({ id: nyPersonId, organisasjonId: organisasjon.id, navn, epost, telefon });
  } catch (err) {
    if (erDuplikatEpostFeil(err)) return { error: DUPLIKAT_EPOST_FEIL };
    throw err;
  }

  if (gyldigeGruppeIder.length > 0) {
    await db
      .insert(personGrupper)
      .values(gyldigeGruppeIder.map((gruppeId) => ({ id: nyId(), personId: nyPersonId, gruppeId })));
  }

  revalidatePath(`/${orgSlug}/medlemmer`);
  return {};
}

export type MasseState = { lagtTil: number } | { error: string };

const MAKS_MASSEINNLEGGELSE_RADER = 300;

// Duplikater (e-post finnes allerede i orgen, enten fra før i databasen eller
// tidligere i samme innlimte batch) blokkerer IKKE innsendingen og rapporteres
// ikke tilbake — de oppdateres stille (navn + evt. ny gruppe lagt til i tillegg
// til eksisterende), se claude.md-beslutning om masseinnleggelse.
export async function leggTilMedlemmer(
  orgSlug: string,
  gruppeId: string | null,
  rader: { navn: string; epost: string | null }[],
): Promise<MasseState> {
  if (rader.length > MAKS_MASSEINNLEGGELSE_RADER) {
    return { error: `Maks ${MAKS_MASSEINNLEGGELSE_RADER} medlemmer om gangen.` };
  }

  const organisasjon = await finnGodkjentOrganisasjon(orgSlug);
  if (!organisasjon) return { error: "Ikke innlogget." };

  const orgGrupper = await db
    .select({ id: grupper.id })
    .from(grupper)
    .where(eq(grupper.organisasjonId, organisasjon.id));
  const gyldigGruppeId = gruppeId && orgGrupper.some((g) => g.id === gruppeId) ? gruppeId : null;
  if (orgGrupper.length > 0 && !gyldigGruppeId) {
    return { error: "Velg minst én gruppe." };
  }

  const eksisterende = await db
    .select({ id: personer.id, epost: personer.epost })
    .from(personer)
    .where(eq(personer.organisasjonId, organisasjon.id));
  const personIdPerEpost = new Map<string, string>();
  for (const p of eksisterende) {
    if (p.epost) personIdPerEpost.set(p.epost, p.id);
  }

  const eksisterendeIder = eksisterende.map((p) => p.id);
  const eksisterendeGruppekoblinger =
    eksisterendeIder.length === 0
      ? []
      : await db
          .select({ personId: personGrupper.personId, gruppeId: personGrupper.gruppeId })
          .from(personGrupper)
          .where(inArray(personGrupper.personId, eksisterendeIder));
  const harGruppe = new Set(eksisterendeGruppekoblinger.map((k) => `${k.personId}:${k.gruppeId}`));

  let lagtTil = 0;
  for (const rad of rader) {
    const navn = rad.navn.trim();
    if (!navn) continue;
    const epost = rad.epost ? rad.epost.trim().toLowerCase() : null;

    const eksisterendePersonId = epost ? personIdPerEpost.get(epost) : undefined;
    if (eksisterendePersonId) {
      await db
        .update(personer)
        .set({ navn, sistOppdatert: new Date() })
        .where(eq(personer.id, eksisterendePersonId));
      if (gyldigGruppeId && !harGruppe.has(`${eksisterendePersonId}:${gyldigGruppeId}`)) {
        await db.insert(personGrupper).values({ id: nyId(), personId: eksisterendePersonId, gruppeId: gyldigGruppeId });
        harGruppe.add(`${eksisterendePersonId}:${gyldigGruppeId}`);
      }
      continue;
    }

    const nyPersonId = nyId();
    await db.insert(personer).values({ id: nyPersonId, organisasjonId: organisasjon.id, navn, epost });
    if (gyldigGruppeId) {
      await db.insert(personGrupper).values({ id: nyId(), personId: nyPersonId, gruppeId: gyldigGruppeId });
      harGruppe.add(`${nyPersonId}:${gyldigGruppeId}`);
    }
    if (epost) personIdPerEpost.set(epost, nyPersonId);
    lagtTil++;
  }

  revalidatePath(`/${orgSlug}/medlemmer`);
  return { lagtTil };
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

// Admin håndhever ingenting ennå (se validated-roaming-falcon.md Del 6) — flagget
// lagres og vises, men ingen handling sjekker det. En redigerbar avkrysningsboks
// gir derfor ingen ny makt til noen, i motsetning til om tillatelsesmatrisen
// allerede var koblet inn.
export async function settPersonAdmin(orgSlug: string, personId: string, erAdmin: boolean): Promise<void> {
  const organisasjon = await finnGodkjentOrganisasjon(orgSlug);
  if (!organisasjon) return;

  const personRader = await db
    .select({ organisasjonId: personer.organisasjonId })
    .from(personer)
    .where(eq(personer.id, personId))
    .limit(1);
  const person = personRader[0];
  if (!person || person.organisasjonId !== organisasjon.id) return;

  await db.update(personer).set({ erAdmin }).where(eq(personer.id, personId));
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

export async function slettGruppe(orgSlug: string, gruppeId: string): Promise<GruppeState> {
  const organisasjon = await finnGodkjentOrganisasjon(orgSlug);
  if (!organisasjon) return { error: "Ikke innlogget." };

  const gruppeRader = await db
    .select({ organisasjonId: grupper.organisasjonId })
    .from(grupper)
    .where(eq(grupper.id, gruppeId))
    .limit(1);
  const gruppe = gruppeRader[0];
  if (!gruppe || gruppe.organisasjonId !== organisasjon.id) return { error: "Fant ikke gruppen." };

  const gjenvarendeGrupper = await db
    .select({ id: grupper.id })
    .from(grupper)
    .where(and(eq(grupper.organisasjonId, organisasjon.id), ne(grupper.id, gruppeId)));

  // Blokker sletting hvis den etterlater medlemmer helt uten gruppe — men kun
  // når organisasjonen faktisk har andre grupper å tilby (er dette den siste
  // gruppen i det hele tatt, finnes ingen gruppe å kreve, og sletting er trygg).
  if (gjenvarendeGrupper.length > 0) {
    const medlemmerIGruppen = await db
      .select({ personId: personGrupper.personId })
      .from(personGrupper)
      .where(eq(personGrupper.gruppeId, gruppeId));

    if (medlemmerIGruppen.length > 0) {
      const personIder = medlemmerIGruppen.map((m) => m.personId);
      const andreGrupperRader = await db
        .select({ personId: personGrupper.personId })
        .from(personGrupper)
        .where(and(inArray(personGrupper.personId, personIder), ne(personGrupper.gruppeId, gruppeId)));
      const harAndreGrupper = new Set(andreGrupperRader.map((r) => r.personId));
      const antallGruppelose = personIder.filter((id) => !harAndreGrupper.has(id)).length;
      if (antallGruppelose > 0) {
        return {
          error: `${antallGruppelose} medlem${antallGruppelose === 1 ? "" : "mer"} har kun denne gruppen. Gi dem en annen gruppe før du sletter denne.`,
        };
      }
    }
  }

  await db.delete(grupper).where(eq(grupper.id, gruppeId));
  revalidatePath(`/${orgSlug}/medlemmer`);
  return {};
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
  const orgGrupper = await db
    .select({ id: grupper.id })
    .from(grupper)
    .where(eq(grupper.organisasjonId, organisasjon.id));
  const gyldigeIder = orgGrupper.map((g) => g.id).filter((id) => gruppeIder.includes(id));

  // Alle medlemmer må ha minst én gruppe (så lenge organisasjonen har grupper i det
  // hele tatt) — klienten hindrer allerede at siste avkrysning fjernes, men dette er
  // den reelle håndhevingen. Avviser stille i stedet for å etterlate et gruppeløst
  // medlem, se hentInvitertRoster for konsekvensen av det.
  if (orgGrupper.length > 0 && gyldigeIder.length === 0) return;

  await db.delete(personGrupper).where(eq(personGrupper.personId, personId));
  if (gyldigeIder.length > 0) {
    await db
      .insert(personGrupper)
      .values(gyldigeIder.map((gruppeId) => ({ id: nyId(), personId, gruppeId })));
  }

  revalidatePath(`/${orgSlug}/medlemmer`);
}
