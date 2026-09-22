"use server";

import { and, desc, eq, gt } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { anmeldelser } from "@/db/schema";
import { nyId } from "@/lib/id";

export type SendAnmeldelseState = { error?: string; success?: boolean };

const MAKS_LENGDE = 240;
const RATE_LIMIT_MS = 60_000;

export async function sendAnmeldelse(
  _prevState: SendAnmeldelseState,
  formData: FormData,
): Promise<SendAnmeldelseState> {
  const stjerner = Number(formData.get("stjerner"));
  const avsender = String(formData.get("avsender") ?? "").trim() || null;
  const tekst = String(formData.get("tekst") ?? "").trim();
  const anbefalerRaw = formData.get("anbefaler");

  if (!Number.isInteger(stjerner) || stjerner < 1 || stjerner > 5) {
    return { error: "Velg antall stjerner." };
  }
  if (!tekst) {
    return { error: "Skriv en kort anmeldelse først." };
  }
  if (tekst.length > MAKS_LENGDE) {
    return { error: `Anmeldelsen kan være maks ${MAKS_LENGDE} tegn.` };
  }
  if (anbefalerRaw !== "ja" && anbefalerRaw !== "nei") {
    return { error: "Vil du anbefale Kom´an til en kollega?" };
  }

  const headerListe = await headers();
  const ip = headerListe.get("x-forwarded-for")?.split(",")[0]?.trim() || null;

  if (ip) {
    const nylige = await db
      .select({ id: anmeldelser.id })
      .from(anmeldelser)
      .where(and(eq(anmeldelser.ip, ip), gt(anmeldelser.opprettet, new Date(Date.now() - RATE_LIMIT_MS))))
      .orderBy(desc(anmeldelser.opprettet))
      .limit(1);
    if (nylige.length > 0) {
      return { error: "Du sendte nettopp en anmeldelse — vent litt før du sender en ny." };
    }
  }

  try {
    await db.insert(anmeldelser).values({
      id: nyId(),
      stjerner,
      avsender,
      tekst,
      anbefaler: anbefalerRaw === "ja",
      ip,
    });
  } catch (err) {
    console.error("sendAnmeldelse failed", err);
    return { error: "Klarte ikke å sende anmeldelsen akkurat nå. Prøv igjen om litt." };
  }

  return { success: true };
}
