"use server";

import { redirect } from "next/navigation";
import { db } from "@/db";
import { arrangementer, delarrangementer, personer } from "@/db/schema";
import { nyId, nyKortkode } from "@/lib/id";
import { hashPassord } from "@/lib/password";

export type OpprettArrangementState = { error?: string };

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

  const tidspunkt = new Date(tidspunktRaw);
  if (Number.isNaN(tidspunkt.getTime())) {
    return { error: "Ugyldig tidspunkt." };
  }

  const delarrangementNavn = formData.getAll("delarrangementNavn").map(String);
  const delarrangementTidspunkt = formData.getAll("delarrangementTidspunkt").map(String);
  const delarrangementMiddag = formData.getAll("delarrangementMiddag").map(String);

  const gjester = String(formData.get("gjester") ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [navn, epost] = line.split(",").map((s) => s.trim());
      return { navn, epost };
    })
    .filter((g) => g.navn && g.epost);

  const arrangementId = nyId();
  const kortkode = nyKortkode();

  try {
    await db.insert(arrangementer).values({
      id: arrangementId,
      kortkode,
      tittel,
      tidspunkt,
      stedNavn,
      adminPassordHash: await hashPassord(adminPassord),
    });

    const delarrangementRader = delarrangementNavn
      .map((navn, i) => ({
        navn: navn.trim(),
        tidspunktRaw: delarrangementTidspunkt[i] || tidspunktRaw,
        middag: delarrangementMiddag[i] === "on",
      }))
      .filter((rad) => rad.navn);

    if (delarrangementRader.length > 0) {
      await db.insert(delarrangementer).values(
        delarrangementRader.map((rad) => ({
          id: nyId(),
          arrangementId,
          navn: rad.navn,
          tidspunkt: new Date(rad.tidspunktRaw),
          tilbyrMiddag: rad.middag,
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
