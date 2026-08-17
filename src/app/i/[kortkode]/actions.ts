"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { arrangementer, delarrangementer, personer, svar, svarStatus, type SvarStatus } from "@/db/schema";
import { nyId } from "@/lib/id";

export type SendSvarState = { error?: string; success?: boolean; verified?: boolean };

function erGyldigStatus(verdi: string): verdi is SvarStatus {
  return (svarStatus as readonly string[]).includes(verdi);
}

export async function sendSvar(
  kortkode: string,
  _prevState: SendSvarState,
  formData: FormData,
): Promise<SendSvarState> {
  const personId = String(formData.get("personId") ?? "").trim();
  const nyttNavn = String(formData.get("nyttNavn") ?? "").trim();
  const epost = String(formData.get("epost") ?? "").trim();
  const telefon = String(formData.get("telefon") ?? "").trim();
  const kommentar = String(formData.get("kommentar") ?? "").trim();
  const allergier = formData
    .getAll("allergi")
    .map(String)
    .map((a) => a.trim())
    .filter(Boolean);
  const delarrangementIder = formData.getAll("delarrangementId").map(String);
  const delarrangementStatuser = formData.getAll("delarrangementStatus").map(String);

  if (!personId && !nyttNavn) {
    return { error: "Velg navnet ditt, eller registrer deg som ny gjest." };
  }

  try {
    const arrangementRader = await db
      .select({ id: arrangementer.id, organisasjonId: arrangementer.organisasjonId })
      .from(arrangementer)
      .where(eq(arrangementer.kortkode, kortkode))
      .limit(1);
    const arrangement = arrangementRader[0];
    if (!arrangement) return { error: "Fant ikke arrangementet." };

    const deler = await db
      .select({ id: delarrangementer.id })
      .from(delarrangementer)
      .where(eq(delarrangementer.arrangementId, arrangement.id));
    const gyldigeDelIder = new Set(deler.map((d) => d.id));

    let aktivPersonId: string;
    let verified: boolean;

    if (personId) {
      const eksisterende = await db
        .select({ id: personer.id, verified: personer.verified })
        .from(personer)
        .where(and(eq(personer.id, personId), eq(personer.organisasjonId, arrangement.organisasjonId)))
        .limit(1);
      if (!eksisterende[0]) return { error: "Fant ikke gjesten. Prøv å laste siden på nytt." };

      aktivPersonId = personId;
      verified = eksisterende[0].verified;
      await db
        .update(personer)
        .set({
          epost: epost || null,
          telefon: telefon || null,
          allergier,
          kommentar: kommentar || null,
          sistOppdatert: new Date(),
        })
        .where(eq(personer.id, personId));
    } else {
      aktivPersonId = nyId();
      verified = false;
      await db.insert(personer).values({
        id: aktivPersonId,
        organisasjonId: arrangement.organisasjonId,
        navn: nyttNavn,
        epost: epost || null,
        telefon: telefon || null,
        allergier,
        kommentar: kommentar || null,
        verified: false,
      });
    }

    for (let i = 0; i < delarrangementIder.length; i++) {
      const delId = delarrangementIder[i];
      const status = delarrangementStatuser[i];
      if (!gyldigeDelIder.has(delId) || !erGyldigStatus(status)) continue;
      await db
        .insert(svar)
        .values({ id: nyId(), personId: aktivPersonId, delarrangementId: delId, status })
        .onConflictDoUpdate({ target: [svar.personId, svar.delarrangementId], set: { status } });
    }

    revalidatePath(`/a/${kortkode}`);
    return { success: true, verified };
  } catch (err) {
    console.error("sendSvar failed", err);
    return { error: "Klarte ikke å registrere svaret akkurat nå. Prøv igjen om litt." };
  }
}

export type GjesteInfo = {
  epost: string | null;
  telefon: string | null;
  allergier: string[];
  kommentar: string | null;
  svar: { delarrangementId: string; status: SvarStatus }[];
};

export async function hentGjesteInfo(kortkode: string, personId: string): Promise<GjesteInfo | null> {
  const arrangementRader = await db
    .select({ organisasjonId: arrangementer.organisasjonId })
    .from(arrangementer)
    .where(eq(arrangementer.kortkode, kortkode))
    .limit(1);
  const arrangement = arrangementRader[0];
  if (!arrangement) return null;

  const personRader = await db
    .select({
      epost: personer.epost,
      telefon: personer.telefon,
      allergier: personer.allergier,
      kommentar: personer.kommentar,
    })
    .from(personer)
    .where(and(eq(personer.id, personId), eq(personer.organisasjonId, arrangement.organisasjonId)))
    .limit(1);
  const person = personRader[0];
  if (!person) return null;

  const eksisterendeSvar = await db
    .select({ delarrangementId: svar.delarrangementId, status: svar.status })
    .from(svar)
    .where(eq(svar.personId, personId));

  return { ...person, svar: eksisterendeSvar };
}
