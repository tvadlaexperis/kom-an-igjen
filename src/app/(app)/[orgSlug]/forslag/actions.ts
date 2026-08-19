"use server";

import { and, desc, eq, gt } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { aktivitetsforslag, organisasjoner } from "@/db/schema";
import { nyId } from "@/lib/id";

export type SendAktivitetsforslagState = { error?: string; success?: boolean };

const MAKS_LENGDE = 1000;
const RATE_LIMIT_MS = 60_000;

export async function sendAktivitetsforslag(
  orgSlug: string,
  _prevState: SendAktivitetsforslagState,
  formData: FormData,
): Promise<SendAktivitetsforslagState> {
  const tekst = String(formData.get("forslag") ?? "").trim();

  if (!tekst) {
    return { error: "Skriv inn et forslag først." };
  }
  if (tekst.split(/\s+/).length < 2) {
    return { error: "Skriv litt mer om forslaget ditt." };
  }
  if (tekst.length > MAKS_LENGDE) {
    return { error: `Forslaget kan være maks ${MAKS_LENGDE} tegn.` };
  }

  const orgRader = await db
    .select({ id: organisasjoner.id })
    .from(organisasjoner)
    .where(eq(organisasjoner.slug, orgSlug))
    .limit(1);
  const organisasjon = orgRader[0];
  if (!organisasjon) {
    return { error: "Fant ikke organisasjonen." };
  }

  const headerListe = await headers();
  const ip = headerListe.get("x-forwarded-for")?.split(",")[0]?.trim() || null;

  if (ip) {
    const nylige = await db
      .select({ id: aktivitetsforslag.id })
      .from(aktivitetsforslag)
      .where(
        and(
          eq(aktivitetsforslag.ip, ip),
          gt(aktivitetsforslag.opprettet, new Date(Date.now() - RATE_LIMIT_MS)),
        ),
      )
      .orderBy(desc(aktivitetsforslag.opprettet))
      .limit(1);
    if (nylige.length > 0) {
      return { error: "Du sendte nettopp et forslag — vent litt før du sender et nytt." };
    }
  }

  try {
    await db.insert(aktivitetsforslag).values({
      id: nyId(),
      organisasjonId: organisasjon.id,
      tekst,
      ip,
    });
  } catch (err) {
    console.error("sendAktivitetsforslag failed", err);
    return { error: "Klarte ikke å sende forslaget akkurat nå. Prøv igjen om litt." };
  }

  return { success: true };
}
