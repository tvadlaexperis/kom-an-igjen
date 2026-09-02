"use server";

import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  arrangementer,
  arrangementSporsmal,
  arrangementSvar,
  delarrangementer,
  grupper,
  kjoringStatus,
  personer,
  personGrupper,
  sporsmalSvar,
  svar,
  svarStatus,
  type KjoringStatus,
  type SvarStatus,
} from "@/db/schema";
import { nyId } from "@/lib/id";
import { forOfte } from "@/lib/rateLimit";

export type SendSvarState = { error?: string; success?: boolean; verified?: boolean };

function erGyldigStatus(verdi: string): verdi is SvarStatus {
  return (svarStatus as readonly string[]).includes(verdi);
}

function erGyldigKjoringStatus(verdi: string): verdi is KjoringStatus {
  return (kjoringStatus as readonly string[]).includes(verdi);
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
  const sporsmalIder = formData.getAll("sporsmalId").map(String);
  const sporsmalSvarVerdier = formData.getAll("sporsmalSvar").map(String);
  const overordnetStatus = String(formData.get("overordnetStatus") ?? "");
  const kjoringRaw = String(formData.get("kjoring") ?? "");
  const kjoringPlasserRaw = String(formData.get("kjoringPlasser") ?? "");
  const kjoring = erGyldigKjoringStatus(kjoringRaw) ? kjoringRaw : null;
  const kjoringPlasser = kjoring === "kjorer_med_plass" ? Number(kjoringPlasserRaw) || null : null;

  if (!personId && !nyttNavn) {
    return { error: "Velg navnet ditt, eller registrer deg som ny gjest." };
  }

  try {
    const arrangementRader = await db
      .select({ id: arrangementer.id, organisasjonId: arrangementer.organisasjonId, svarfrist: arrangementer.svarfrist })
      .from(arrangementer)
      .where(eq(arrangementer.kortkode, kortkode))
      .limit(1);
    const arrangement = arrangementRader[0];
    if (!arrangement) return { error: "Fant ikke arrangementet." };
    if (arrangement.svarfrist && arrangement.svarfrist.getTime() < Date.now()) {
      return { error: "Påmeldingsfristen er passert." };
    }

    const deler = await db
      .select({ id: delarrangementer.id })
      .from(delarrangementer)
      .where(eq(delarrangementer.arrangementId, arrangement.id));
    const gyldigeDelIder = new Set(deler.map((d) => d.id));

    const sporsmalRader = await db
      .select({ id: arrangementSporsmal.id })
      .from(arrangementSporsmal)
      .where(eq(arrangementSporsmal.arrangementId, arrangement.id));
    const gyldigeSporsmalIder = new Set(sporsmalRader.map((s) => s.id));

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
        verified: false,
      });

      // Alle medlemmer må ha minst én gruppe (se hentInvitertRoster) — en
      // selvregistrert gjest får samme standardgruppe som admin sin "Legg til
      // medlem"-flyt (fortrinnsvis "Konsulenter", ellers organisasjonens første
      // gruppe). Admin kan justere gruppen senere på Medlemmer-siden.
      const orgGrupper = await db
        .select({ id: grupper.id, navn: grupper.navn })
        .from(grupper)
        .where(eq(grupper.organisasjonId, arrangement.organisasjonId));
      const standardGruppe = orgGrupper.find((g) => /konsulent/i.test(g.navn)) ?? orgGrupper[0];
      if (standardGruppe) {
        await db.insert(personGrupper).values({ id: nyId(), personId: aktivPersonId, gruppeId: standardGruppe.id });
      }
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

    for (let i = 0; i < sporsmalIder.length; i++) {
      const spId = sporsmalIder[i];
      const svarVerdi = sporsmalSvarVerdier[i];
      if (!gyldigeSporsmalIder.has(spId) || (svarVerdi !== "ja" && svarVerdi !== "nei")) continue;
      const svarBool = svarVerdi === "ja";
      await db
        .insert(sporsmalSvar)
        .values({ id: nyId(), personId: aktivPersonId, sporsmalId: spId, svar: svarBool })
        .onConflictDoUpdate({ target: [sporsmalSvar.personId, sporsmalSvar.sporsmalId], set: { svar: svarBool } });
    }

    if (erGyldigStatus(overordnetStatus)) {
      await db
        .insert(arrangementSvar)
        .values({
          id: nyId(),
          personId: aktivPersonId,
          arrangementId: arrangement.id,
          status: overordnetStatus,
          kjoring,
          kjoringPlasser,
          kommentar: kommentar || null,
          sistOppdatert: new Date(),
        })
        .onConflictDoUpdate({
          target: [arrangementSvar.personId, arrangementSvar.arrangementId],
          set: {
            status: overordnetStatus,
            kjoring,
            kjoringPlasser,
            kommentar: kommentar || null,
            sistOppdatert: new Date(),
          },
        });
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
  overordnetStatus: SvarStatus | null;
  kjoring: KjoringStatus | null;
  kjoringPlasser: number | null;
  sporsmalSvar: { sporsmalId: string; svar: boolean }[];
};

// personId hentes fra en offentlig, uinnlogget roster-liste ({id, navn} for hele org-et,
// se page.tsx) — uten en IP-basert begrensning her kunne noen loopet over alle id-ene og
// scrapet e-post/telefon/allergier/kommentar for hele gjestelisten på sekunder.
const OPPSLAG_VINDU_MS = 60_000;
const OPPSLAG_MAKS = 10;

export async function hentGjesteInfo(kortkode: string, personId: string): Promise<GjesteInfo | null> {
  const headerListe = await headers();
  const ip = headerListe.get("x-forwarded-for")?.split(",")[0]?.trim() || "ukjent";
  if (forOfte(`gjesteinfo:${ip}`, OPPSLAG_MAKS, OPPSLAG_VINDU_MS)) return null;

  const arrangementRader = await db
    .select({ id: arrangementer.id, organisasjonId: arrangementer.organisasjonId })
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
    })
    .from(personer)
    .where(and(eq(personer.id, personId), eq(personer.organisasjonId, arrangement.organisasjonId)))
    .limit(1);
  const person = personRader[0];
  if (!person) return null;

  const [eksisterendeSvar, eksisterendeOverordnet, eksisterendeSporsmalSvar] = await Promise.all([
    db
      .select({ delarrangementId: svar.delarrangementId, status: svar.status })
      .from(svar)
      .where(eq(svar.personId, personId)),
    db
      .select({
        status: arrangementSvar.status,
        kjoring: arrangementSvar.kjoring,
        kjoringPlasser: arrangementSvar.kjoringPlasser,
        kommentar: arrangementSvar.kommentar,
      })
      .from(arrangementSvar)
      .where(and(eq(arrangementSvar.personId, personId), eq(arrangementSvar.arrangementId, arrangement.id)))
      .limit(1),
    db
      .select({ sporsmalId: sporsmalSvar.sporsmalId, svar: sporsmalSvar.svar })
      .from(sporsmalSvar)
      .innerJoin(arrangementSporsmal, eq(sporsmalSvar.sporsmalId, arrangementSporsmal.id))
      .where(and(eq(sporsmalSvar.personId, personId), eq(arrangementSporsmal.arrangementId, arrangement.id))),
  ]);

  return {
    ...person,
    kommentar: eksisterendeOverordnet[0]?.kommentar ?? null,
    svar: eksisterendeSvar,
    overordnetStatus: eksisterendeOverordnet[0]?.status ?? null,
    kjoring: eksisterendeOverordnet[0]?.kjoring ?? null,
    kjoringPlasser: eksisterendeOverordnet[0]?.kjoringPlasser ?? null,
    sporsmalSvar: eksisterendeSporsmalSvar,
  };
}
