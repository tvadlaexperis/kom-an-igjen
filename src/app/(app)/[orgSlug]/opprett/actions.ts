"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { aktivitetsforslag, arrangementer, delarrangementer } from "@/db/schema";
import { nyId, nyKortkode } from "@/lib/id";
import { hashPassord } from "@/lib/password";

export type OpprettArrangementState = { error?: string };

function parseDato(raw: string): Date | null {
  if (!raw) return null;
  const dato = new Date(raw);
  return Number.isNaN(dato.getTime()) ? null : dato;
}

export async function opprettArrangement(
  organisasjonId: string,
  _prevState: OpprettArrangementState,
  formData: FormData,
): Promise<OpprettArrangementState> {
  const tittel = String(formData.get("tittel") ?? "").trim();
  const tidspunktRaw = String(formData.get("tidspunkt") ?? "");
  const stedNavn = String(formData.get("stedNavn") ?? "").trim();
  const infotekst = String(formData.get("infotekst") ?? "").trim() || null;
  const allergenerListe = String(formData.get("allergener") ?? "")
    .split(",")
    .map((a) => a.trim())
    .filter(Boolean);
  const allergener = allergenerListe.length > 0 ? allergenerListe : null;
  const sporOmKjoring = formData.get("sporOmKjoring") === "on";
  const adminPassord = String(formData.get("adminPassord") ?? "");

  if (!tittel || !tidspunktRaw || !stedNavn || adminPassord.length < 4) {
    return { error: "Fyll ut tittel, tidspunkt, sted og et adminpassord (minst 4 tegn)." };
  }

  const tidspunkt = parseDato(tidspunktRaw);
  if (!tidspunkt) {
    return { error: "Ugyldig tidspunkt." };
  }
  const sluttTidspunkt = parseDato(String(formData.get("sluttTidspunkt") ?? ""));

  const delarrangementNavn = formData.getAll("delarrangementNavn").map(String);
  const delarrangementTidspunkt = formData.getAll("delarrangementTidspunkt").map(String);
  const delarrangementSluttTidspunkt = formData.getAll("delarrangementSluttTidspunkt").map(String);
  const delarrangementSted = formData.getAll("delarrangementSted").map(String);

  const arrangementId = nyId();
  const kortkode = nyKortkode();

  try {
    await db.insert(arrangementer).values({
      id: arrangementId,
      organisasjonId,
      kortkode,
      tittel,
      tidspunkt,
      sluttTidspunkt,
      stedNavn,
      infotekst,
      allergener,
      sporOmKjoring,
      adminPassordHash: await hashPassord(adminPassord),
    });

    // Avkrysningsbokser sender ingen verdi når de er uhuket, så matservering kan ikke
    // leses via getAll() som en parallell array slik de andre feltene gjør — hvert
    // felt navngis med radens indeks (delarrangementMatservering-0, -1, …) i stedet.
    const delarrangementRader = delarrangementNavn
      .map((navn, i) => ({
        navn: navn.trim(),
        tidspunkt: parseDato(delarrangementTidspunkt[i] || tidspunktRaw) ?? tidspunkt,
        sluttTidspunkt: parseDato(delarrangementSluttTidspunkt[i] || ""),
        stedNavn: delarrangementSted[i]?.trim() || null,
        matservering: formData.get(`delarrangementMatservering-${i}`) === "on",
        matType: String(formData.get(`delarrangementMatType-${i}`) ?? "").trim() || null,
      }))
      .filter((rad) => rad.navn);

    if (delarrangementRader.length > 0) {
      await db.insert(delarrangementer).values(
        delarrangementRader.map((rad) => ({
          id: nyId(),
          arrangementId,
          navn: rad.navn,
          tidspunkt: rad.tidspunkt,
          sluttTidspunkt: rad.sluttTidspunkt,
          stedNavn: rad.stedNavn,
          matservering: rad.matservering,
          matType: rad.matservering ? rad.matType : null,
        })),
      );
    }
    const forslagId = String(formData.get("forslagId") ?? "").trim();
    if (forslagId) {
      await db
        .update(aktivitetsforslag)
        .set({ brukt: true })
        .where(eq(aktivitetsforslag.id, forslagId));
    }
  } catch (err) {
    console.error("opprettArrangement failed", err);
    return { error: "Klarte ikke å opprette arrangementet akkurat nå. Prøv igjen om litt." };
  }

  // redirect() kaster internt (NEXT_REDIRECT) — må stå utenfor try/catch,
  // ellers fanges den som en feil og redirecten skjer aldri.
  redirect(`/i/${kortkode}?ny=1`);
}
