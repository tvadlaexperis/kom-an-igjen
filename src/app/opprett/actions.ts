"use server";

import { redirect } from "next/navigation";
import { db } from "@/db";
import { arrangementer, delarrangementer, personer } from "@/db/schema";
import { nyId, nyKortkode } from "@/lib/id";
import { hashPassord } from "@/lib/password";

export type OpprettArrangementState = { error?: string };

function parseDato(raw: string): Date | null {
  if (!raw) return null;
  const dato = new Date(raw);
  return Number.isNaN(dato.getTime()) ? null : dato;
}

export async function opprettArrangement(
  _prevState: OpprettArrangementState,
  formData: FormData,
): Promise<OpprettArrangementState> {
  const tittel = String(formData.get("tittel") ?? "").trim();
  const tidspunktRaw = String(formData.get("tidspunkt") ?? "");
  const stedNavn = String(formData.get("stedNavn") ?? "").trim();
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

  const gjester = String(formData.get("gjester") ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [navn, epost] = line.split(",").map((s) => s.trim());
      return { navn, epost: epost || null };
    })
    .filter((g) => g.navn);

  const arrangementId = nyId();
  const kortkode = nyKortkode();

  try {
    await db.insert(arrangementer).values({
      id: arrangementId,
      kortkode,
      tittel,
      tidspunkt,
      sluttTidspunkt,
      stedNavn,
      adminPassordHash: await hashPassord(adminPassord),
    });

    const delarrangementRader = delarrangementNavn
      .map((navn, i) => ({
        navn: navn.trim(),
        tidspunkt: parseDato(delarrangementTidspunkt[i] || tidspunktRaw) ?? tidspunkt,
        sluttTidspunkt: parseDato(delarrangementSluttTidspunkt[i] || ""),
        stedNavn: delarrangementSted[i]?.trim() || null,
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
        })),
      );
    }

    if (gjester.length > 0) {
      await db.insert(personer).values(
        gjester.map((g) => ({
          id: nyId(),
          arrangementId,
          navn: g.navn,
          epost: g.epost,
          verified: true,
        })),
      );
    }
  } catch (err) {
    console.error("opprettArrangement failed", err);
    return { error: "Klarte ikke å opprette arrangementet akkurat nå. Prøv igjen om litt." };
  }

  // redirect() kaster internt (NEXT_REDIRECT) — må stå utenfor try/catch,
  // ellers fanges den som en feil og redirecten skjer aldri.
  redirect(`/i/${kortkode}?ny=1`);
}
