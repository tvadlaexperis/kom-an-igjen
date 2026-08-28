"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { arrangementer, arrangementGrupper, arrangementSvar, delarrangementer, organisasjoner, svar } from "@/db/schema";
import { nyId } from "@/lib/id";
import { harOrgSesjon } from "@/lib/orgSesjon";
import { tilSetningsformat } from "@/lib/tekstFormat";

export type OppdaterArrangementState = { error?: string };

function parseDato(raw: string): Date | null {
  if (!raw) return null;
  const dato = new Date(raw);
  return Number.isNaN(dato.getTime()) ? null : dato;
}

export async function oppdaterArrangement(
  arrangementId: string,
  kortkode: string,
  _prevState: OppdaterArrangementState,
  formData: FormData,
): Promise<OppdaterArrangementState> {
  const eksisterendeRader = await db.select().from(arrangementer).where(eq(arrangementer.id, arrangementId)).limit(1);
  const eksisterende = eksisterendeRader[0];
  if (!eksisterende) {
    return { error: "Fant ikke arrangementet." };
  }
  if (!(await harOrgSesjon(eksisterende.organisasjonId))) {
    return { error: "Ikke tilgang." };
  }

  const tittel = tilSetningsformat(String(formData.get("tittel") ?? "").trim());
  const tidspunktRaw = String(formData.get("tidspunkt") ?? "");
  const stedNavn = String(formData.get("stedNavn") ?? "").trim();
  const infotekst = tilSetningsformat(String(formData.get("infotekst") ?? "").trim()) || null;
  const allergenerListe = String(formData.get("allergener") ?? "")
    .split(",")
    .map((a) => a.trim())
    .filter(Boolean);
  const allergener = allergenerListe.length > 0 ? allergenerListe : null;
  const sporOmKjoring = formData.get("sporOmKjoring") === "on";

  if (!tittel || !tidspunktRaw || !stedNavn) {
    return { error: "Fyll ut tittel, tidspunkt og sted." };
  }

  const tidspunkt = parseDato(tidspunktRaw);
  if (!tidspunkt) {
    return { error: "Ugyldig tidspunkt." };
  }
  const sluttTidspunkt = parseDato(String(formData.get("sluttTidspunkt") ?? ""));

  const delarrangementId = formData.getAll("delarrangementId").map(String);
  const delarrangementNavn = formData.getAll("delarrangementNavn").map(String);
  const delarrangementTidspunkt = formData.getAll("delarrangementTidspunkt").map(String);
  const delarrangementSluttTidspunkt = formData.getAll("delarrangementSluttTidspunkt").map(String);
  const delarrangementSted = formData.getAll("delarrangementSted").map(String);

  const innsendteRader = delarrangementNavn
    .map((navn, i) => ({
      id: delarrangementId[i]?.trim() || null,
      navn: tilSetningsformat(navn.trim()),
      tidspunkt: parseDato(delarrangementTidspunkt[i] || tidspunktRaw) ?? tidspunkt,
      sluttTidspunkt: parseDato(delarrangementSluttTidspunkt[i] || ""),
      stedNavn: delarrangementSted[i]?.trim() || null,
      matservering: formData.get(`delarrangementMatservering-${i}`) === "on",
      matType: String(formData.get(`delarrangementMatType-${i}`) ?? "").trim() || null,
    }))
    .filter((rad) => rad.navn);

  try {
    await db
      .update(arrangementer)
      .set({ tittel, tidspunkt, sluttTidspunkt, stedNavn, infotekst, allergener, sporOmKjoring })
      .where(eq(arrangementer.id, arrangementId));

    const eksisterendeDeler = await db
      .select({ id: delarrangementer.id })
      .from(delarrangementer)
      .where(eq(delarrangementer.arrangementId, arrangementId));
    const eksisterendeIder = new Set(eksisterendeDeler.map((d) => d.id));
    const innsendteIder = new Set(innsendteRader.filter((r) => r.id).map((r) => r.id as string));

    // Programposter som fantes i databasen fra før, men mangler i denne innsendingen,
    // er fjernet av arrangøren. Sletter tilhørende svar-rader eksplisitt i stedet for
    // å stole på FK-cascade — libSQL-klienten i src/db/index.ts skrur ikke eksplisitt
    // på `PRAGMA foreign_keys`, så cascade kan ikke antas aktiv.
    const sletteIder = [...eksisterendeIder].filter((id) => !innsendteIder.has(id));
    for (const id of sletteIder) {
      await db.delete(svar).where(eq(svar.delarrangementId, id));
      await db.delete(delarrangementer).where(eq(delarrangementer.id, id));
    }

    for (const rad of innsendteRader) {
      if (rad.id && eksisterendeIder.has(rad.id)) {
        await db
          .update(delarrangementer)
          .set({
            navn: rad.navn,
            tidspunkt: rad.tidspunkt,
            sluttTidspunkt: rad.sluttTidspunkt,
            stedNavn: rad.stedNavn,
            matservering: rad.matservering,
            matType: rad.matservering ? rad.matType : null,
          })
          .where(eq(delarrangementer.id, rad.id));
      } else {
        await db.insert(delarrangementer).values({
          id: nyId(),
          arrangementId,
          navn: rad.navn,
          tidspunkt: rad.tidspunkt,
          sluttTidspunkt: rad.sluttTidspunkt,
          stedNavn: rad.stedNavn,
          matservering: rad.matservering,
          matType: rad.matservering ? rad.matType : null,
        });
      }
    }
  } catch (err) {
    console.error("oppdaterArrangement failed", err);
    return { error: "Klarte ikke å lagre endringene akkurat nå. Prøv igjen om litt." };
  }

  revalidatePath(`/a/${kortkode}`);
  revalidatePath(`/i/${kortkode}`);

  // redirect() kaster internt (NEXT_REDIRECT) — må stå utenfor try/catch,
  // ellers fanges den som en feil og redirecten skjer aldri.
  redirect(`/a/${kortkode}`);
}

export type SlettArrangementState = { error?: string };

export async function slettArrangement(
  arrangementId: string,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- påkrevd av useActionState sin (state, payload)-signatur
  _prevState: SlettArrangementState,
): Promise<SlettArrangementState> {
  const eksisterendeRader = await db
    .select({ organisasjonId: arrangementer.organisasjonId, orgSlug: organisasjoner.slug })
    .from(arrangementer)
    .innerJoin(organisasjoner, eq(arrangementer.organisasjonId, organisasjoner.id))
    .where(eq(arrangementer.id, arrangementId))
    .limit(1);
  const eksisterende = eksisterendeRader[0];
  if (!eksisterende) {
    return { error: "Fant ikke arrangementet." };
  }
  if (!(await harOrgSesjon(eksisterende.organisasjonId))) {
    return { error: "Ikke tilgang." };
  }

  try {
    // Ingen ekte FK-cascade tilgjengelig (samme begrunnelse som i oppdaterArrangement
    // over) — sletter derfor barnerader eksplisitt, barn-til-forelder-rekkefølge.
    const deler = await db
      .select({ id: delarrangementer.id })
      .from(delarrangementer)
      .where(eq(delarrangementer.arrangementId, arrangementId));
    for (const del of deler) {
      await db.delete(svar).where(eq(svar.delarrangementId, del.id));
    }
    await db.delete(delarrangementer).where(eq(delarrangementer.arrangementId, arrangementId));
    await db.delete(arrangementSvar).where(eq(arrangementSvar.arrangementId, arrangementId));
    await db.delete(arrangementGrupper).where(eq(arrangementGrupper.arrangementId, arrangementId));
    await db.delete(arrangementer).where(eq(arrangementer.id, arrangementId));
  } catch (err) {
    console.error("slettArrangement failed", err);
    return { error: "Klarte ikke å slette arrangementet akkurat nå. Prøv igjen om litt." };
  }

  revalidatePath(`/${eksisterende.orgSlug}`);

  // redirect() kaster internt (NEXT_REDIRECT) — må stå utenfor try/catch.
  redirect(`/${eksisterende.orgSlug}`);
}
