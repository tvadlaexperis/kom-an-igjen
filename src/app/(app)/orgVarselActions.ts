"use server";

import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { aktivitetsforslag, organisasjoner } from "@/db/schema";
import { harOrgSesjon } from "@/lib/orgSesjon";
import { STANDARD_ORG_SLUG } from "@/lib/orgKonstant";

export type ForslagVarsel = { id: string; tekst: string; opprettet: number };

// Kalles fra klienten (OrgVarselBjelle) etter mount, ikke under sideoppbygging —
// holder cookies()-oppslaget unna det delte layout-treet, slik at offentlige
// markedsføringssider fortsatt kan prerendres statisk.
export async function hentForslagVarsler(): Promise<{ antall: number; forslag: ForslagVarsel[] } | null> {
  try {
    const rader = await db
      .select({ id: organisasjoner.id })
      .from(organisasjoner)
      .where(eq(organisasjoner.slug, STANDARD_ORG_SLUG))
      .limit(1);
    const organisasjon = rader[0];
    if (!organisasjon) return null;

    const innlogget = await harOrgSesjon(organisasjon.id);
    if (!innlogget) return null;

    const ubrukteForslag = await db
      .select({ id: aktivitetsforslag.id, tekst: aktivitetsforslag.tekst, opprettet: aktivitetsforslag.opprettet })
      .from(aktivitetsforslag)
      .where(and(eq(aktivitetsforslag.organisasjonId, organisasjon.id), eq(aktivitetsforslag.brukt, false)))
      .orderBy(desc(aktivitetsforslag.opprettet));

    return {
      antall: ubrukteForslag.length,
      forslag: ubrukteForslag.slice(0, 5).map((f) => ({ ...f, opprettet: f.opprettet.getTime() })),
    };
  } catch (err) {
    console.error("hentForslagVarsler failed", err);
    return null;
  }
}
