"use server";

import { and, desc, eq, gt } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { forbedringsforslag } from "@/db/schema";
import { nyId } from "@/lib/id";

export type SendForbedringsforslagState = { error?: string; success?: boolean };

const MAKS_LENGDE = 1000;
const RATE_LIMIT_MS = 60_000;

export async function sendForbedringsforslag(
  _prevState: SendForbedringsforslagState,
  formData: FormData,
): Promise<SendForbedringsforslagState> {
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

  const headerListe = await headers();
  const ip = headerListe.get("x-forwarded-for")?.split(",")[0]?.trim() || null;

  if (ip) {
    const nylige = await db
      .select({ id: forbedringsforslag.id })
      .from(forbedringsforslag)
      .where(
        and(
          eq(forbedringsforslag.ip, ip),
          gt(forbedringsforslag.opprettet, new Date(Date.now() - RATE_LIMIT_MS)),
        ),
      )
      .orderBy(desc(forbedringsforslag.opprettet))
      .limit(1);
    if (nylige.length > 0) {
      return { error: "Du sendte nettopp et forslag — vent litt før du sender et nytt." };
    }
  }

  try {
    await db.insert(forbedringsforslag).values({ id: nyId(), tekst, ip });
  } catch (err) {
    console.error("sendForbedringsforslag failed", err);
    return { error: "Klarte ikke å sende forslaget akkurat nå. Prøv igjen om litt." };
  }

  return { success: true };
}
