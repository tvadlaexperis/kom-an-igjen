"use server";

import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { aktivitetsforslag, arrangementer, arrangementSvar, organisasjoner, personer } from "@/db/schema";
import { harOrgSesjon } from "@/lib/orgSesjon";
import { STANDARD_ORG_SLUG } from "@/lib/orgKonstant";

export type Varsel = {
  id: string;
  tittel: string;
  fremhevet?: string;
  undertekst?: string;
  opprettet: number;
  href: string;
  type: "godkjenning" | "rsvp" | "forslag";
};

const EN_DAG_MS = 24 * 60 * 60 * 1000;

// Kalles fra klienten (OrgVarselBjelle) etter mount, ikke under sideoppbygging —
// holder cookies()-oppslaget unna det delte layout-treet, slik at offentlige
// markedsføringssider fortsatt kan prerendres statisk. Ingen "sett som lest"-state:
// varslinger beregnes bare live fra gjeldende data hver gang bjellen mountes, sorteres
// nyeste-først og faller ut av lista når de er over en dag gamle.
export async function hentVarsler(): Promise<{ antall: number; varsler: Varsel[] } | null> {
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

    const [ubrukteForslag, ventendeGjester, alleArrangementer, jaSvar] = await Promise.all([
      db
        .select({ id: aktivitetsforslag.id, tekst: aktivitetsforslag.tekst, opprettet: aktivitetsforslag.opprettet })
        .from(aktivitetsforslag)
        .where(and(eq(aktivitetsforslag.organisasjonId, organisasjon.id), eq(aktivitetsforslag.brukt, false)))
        .orderBy(desc(aktivitetsforslag.opprettet)),
      db
        .select({ id: personer.id, navn: personer.navn, opprettet: personer.opprettet })
        .from(personer)
        .where(and(eq(personer.organisasjonId, organisasjon.id), eq(personer.verified, false))),
      db
        .select({
          id: arrangementer.id,
          kortkode: arrangementer.kortkode,
          tittel: arrangementer.tittel,
          tidspunkt: arrangementer.tidspunkt,
        })
        .from(arrangementer)
        .where(eq(arrangementer.organisasjonId, organisasjon.id)),
      db
        .select({
          arrangementId: arrangementSvar.arrangementId,
          navn: personer.navn,
          sistOppdatert: arrangementSvar.sistOppdatert,
        })
        .from(arrangementSvar)
        .innerJoin(personer, eq(arrangementSvar.personId, personer.id))
        .where(
          and(
            eq(personer.organisasjonId, organisasjon.id),
            eq(personer.verified, true),
            eq(arrangementSvar.status, "ja"),
          ),
        )
        .orderBy(desc(arrangementSvar.sistOppdatert)),
    ]);

    // Godkjenningskø er org-omfattende (personer hører til org, ikke arrangement) og
    // vises identisk på ethvert arrangements arrangørside — lenk til det nærmeste kommende.
    const nyesteArrangement = [...alleArrangementer].sort((a, b) => a.tidspunkt.getTime() - b.tidspunkt.getTime())[0];
    const godkjenningslenke = nyesteArrangement ? `/a/${nyesteArrangement.kortkode}` : `/${STANDARD_ORG_SLUG}`;

    const godkjenningVarsler: Varsel[] = ventendeGjester.map((g) => ({
      id: `godkjenning-${g.id}`,
      tittel: `${g.navn} venter på godkjenning`,
      href: godkjenningslenke,
      type: "godkjenning" as const,
      opprettet: g.opprettet.getTime(),
    }));

    // jaSvar er hentet nyeste sistOppdatert-først (orderBy over), så navn[0] i hver
    // gruppe er alltid den sist ankomne "ja", og gruppens tidsstempel er dermed
    // ganske enkelt tidsstempelet til det FØRSTE elementet vi ser per arrangement.
    const navnPerArrangement = new Map<string, string[]>();
    const sistOppdatertPerArrangement = new Map<string, number>();
    for (const s of jaSvar) {
      const liste = navnPerArrangement.get(s.arrangementId) ?? [];
      liste.push(s.navn);
      navnPerArrangement.set(s.arrangementId, liste);
      if (!sistOppdatertPerArrangement.has(s.arrangementId)) {
        // Rader fra før sistOppdatert-kolonnen fantes har null her — behandles som
        // uendelig gamle, slik at de naturlig faller ut av 24-timers-filteret under.
        sistOppdatertPerArrangement.set(s.arrangementId, s.sistOppdatert?.getTime() ?? 0);
      }
    }
    const rsvpVarsler: Varsel[] = alleArrangementer.flatMap((a) => {
      const navn = navnPerArrangement.get(a.id);
      if (!navn || navn.length === 0) return [];
      const fremhevet =
        navn.length === 1 ? navn[0] : `${navn[0]} og ${navn.length - 1} ${navn.length - 1 === 1 ? "annen" : "andre"}`;
      const tittel = `${fremhevet} kommer på ${a.tittel}`;
      return [
        {
          id: `rsvp-${a.id}`,
          tittel,
          fremhevet,
          href: `/a/${a.kortkode}`,
          type: "rsvp" as const,
          opprettet: sistOppdatertPerArrangement.get(a.id)!,
        },
      ];
    });

    const forslagVarsler: Varsel[] = ubrukteForslag.map((f) => ({
      id: `forslag-${f.id}`,
      tittel: "Nytt aktivitetsforslag",
      undertekst: f.tekst,
      opprettet: f.opprettet.getTime(),
      href: `/${STANDARD_ORG_SLUG}/forslag-oversikt`,
      type: "forslag" as const,
    }));

    const grense = Date.now() - EN_DAG_MS;
    const varsler = [...godkjenningVarsler, ...rsvpVarsler, ...forslagVarsler]
      .filter((v) => v.opprettet >= grense)
      .sort((a, b) => b.opprettet - a.opprettet);

    return { antall: varsler.length, varsler };
  } catch (err) {
    console.error("hentVarsler failed", err);
    return null;
  }
}
