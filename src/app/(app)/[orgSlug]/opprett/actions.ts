"use server";

import { and, eq, inArray } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { aktivitetsforslag, arrangementer, arrangementGrupper, arrangementSporsmal, arrangementUnntak, delarrangementer, grupper, personer } from "@/db/schema";
import { validerArrangementTider } from "@/lib/arrangementValidering";
import { nyId, nyKortkode } from "@/lib/id";
import { hentInvitertRoster } from "@/lib/inviterteRoster";
import { sendInvitasjonTilPerson } from "@/lib/invitasjonsEpost";
import { loggHendelse } from "@/lib/helsesjekk";
import { tilSetningsformat, tilSetningsformatListe } from "@/lib/tekstFormat";
import { parseOsloDato } from "@/lib/tidssone";

export type OpprettArrangementState = { error?: string; felt?: string };

// Skjulte stedLat/stedLng-felt (StedAutocomplete.tsx) sender alltid en tom streng
// når arrangøren ikke har valgt et Nominatim-treff — skiller det fra en ekte 0-verdi.
function parseKoordinat(raw: string | undefined): number | null {
  if (!raw) return null;
  const tall = Number.parseFloat(raw);
  return Number.isNaN(tall) ? null : tall;
}

export async function opprettArrangement(
  organisasjonId: string,
  _prevState: OpprettArrangementState,
  formData: FormData,
): Promise<OpprettArrangementState> {
  const tittel = tilSetningsformat(String(formData.get("tittel") ?? "").trim());
  const tidspunktRaw = String(formData.get("tidspunkt") ?? "");
  const stedNavn = String(formData.get("stedNavn") ?? "").trim();
  const stedLat = parseKoordinat(String(formData.get("stedLat") ?? ""));
  const stedLng = parseKoordinat(String(formData.get("stedLng") ?? ""));
  const infotekst = tilSetningsformat(String(formData.get("infotekst") ?? "").trim()) || null;
  const allergenerListe = tilSetningsformatListe(String(formData.get("allergener") ?? ""))
    .split(",")
    .map((a) => a.trim())
    .filter(Boolean);
  const allergener = allergenerListe.length > 0 ? allergenerListe : null;
  const sporOmKjoring = formData.get("sporOmKjoring") === "on";

  if (!tittel) {
    return { error: "Fyll ut tittel.", felt: "tittel" };
  }
  if (!tidspunktRaw) {
    return { error: "Fyll ut tidspunkt.", felt: "tidspunkt" };
  }
  if (!stedNavn) {
    return { error: "Fyll ut sted.", felt: "sted" };
  }

  const tidspunkt = parseOsloDato(tidspunktRaw);
  if (!tidspunkt) {
    return { error: "Ugyldig tidspunkt.", felt: "tidspunkt" };
  }
  const sluttTidspunkt = parseOsloDato(String(formData.get("sluttTidspunkt") ?? ""));
  const svarfrist = parseOsloDato(String(formData.get("svarfrist") ?? ""));

  const delarrangementNavn = formData.getAll("delarrangementNavn").map(String);
  const delarrangementTidspunkt = formData.getAll("delarrangementTidspunkt").map(String);
  const delarrangementSluttTidspunkt = formData.getAll("delarrangementSluttTidspunkt").map(String);
  const delarrangementSted = formData.getAll("delarrangementSted").map(String);
  const delarrangementStedLat = formData.getAll("delarrangementStedLat").map(String);
  const delarrangementStedLng = formData.getAll("delarrangementStedLng").map(String);
  const sporsmalTekst = formData
    .getAll("sporsmalTekst")
    .map(String)
    .map((t) => t.trim())
    .filter(Boolean);

  // Avkrysningsbokser sender ingen verdi når de er uhuket, så matservering kan ikke
  // leses via getAll() som en parallell array slik de andre feltene gjør — hvert
  // felt navngis med radens indeks (delarrangementMatservering-0, -1, …) i stedet.
  const delarrangementRader = delarrangementNavn
    .map((navn, i) => ({
      navn: tilSetningsformat(navn.trim()),
      tidspunkt: parseOsloDato(delarrangementTidspunkt[i] || tidspunktRaw) ?? tidspunkt,
      sluttTidspunkt: parseOsloDato(delarrangementSluttTidspunkt[i] || ""),
      stedNavn: delarrangementSted[i]?.trim() || null,
      stedLat: parseKoordinat(delarrangementStedLat[i]),
      stedLng: parseKoordinat(delarrangementStedLng[i]),
      matservering: formData.get(`delarrangementMatservering-${i}`) === "on",
      matType: String(formData.get(`delarrangementMatType-${i}`) ?? "").trim() || null,
      domIndex: i,
    }))
    .filter((rad) => rad.navn);

  // Må skje FØR noe skrives til databasen — ellers ville en ugyldig innsending latt
  // arrangement-raden bli opprettet (uten programposter) selv om vi returnerer en feil.
  const tidsfeil = validerArrangementTider(tidspunkt, sluttTidspunkt, delarrangementRader);
  if (tidsfeil) {
    return {
      error: tidsfeil.melding,
      felt: tidsfeil.delIndex !== undefined ? `del-${tidsfeil.delIndex}-tidspunkt` : "sluttTidspunkt",
    };
  }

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
      stedLat,
      stedLng,
      infotekst,
      allergener,
      sporOmKjoring,
      svarfrist,
    });

    if (delarrangementRader.length > 0) {
      await db.insert(delarrangementer).values(
        delarrangementRader.map((rad) => ({
          id: nyId(),
          arrangementId,
          navn: rad.navn,
          tidspunkt: rad.tidspunkt,
          sluttTidspunkt: rad.sluttTidspunkt,
          stedNavn: rad.stedNavn,
          stedLat: rad.stedLat,
          stedLng: rad.stedLng,
          matservering: rad.matservering,
          matType: rad.matservering ? rad.matType : null,
        })),
      );
    }

    if (sporsmalTekst.length > 0) {
      await db.insert(arrangementSporsmal).values(
        sporsmalTekst.map((tekst, i) => ({
          id: nyId(),
          arrangementId,
          tekst: tilSetningsformat(tekst),
          rekkefolge: i,
        })),
      );
    }
    // Kun grupper som faktisk tilhører denne organisasjonen kan brukes til å avgrense
    // arrangementet — hindrer at noen sender inn en gruppeId fra en annen org via formData.
    const valgteGruppeIder = formData.getAll("gruppeId").map(String);
    if (valgteGruppeIder.length > 0) {
      const gyldigeGrupper = await db
        .select({ id: grupper.id })
        .from(grupper)
        .where(and(eq(grupper.organisasjonId, organisasjonId), inArray(grupper.id, valgteGruppeIder)));
      if (gyldigeGrupper.length > 0) {
        await db.insert(arrangementGrupper).values(
          gyldigeGrupper.map((g) => ({ id: nyId(), arrangementId, gruppeId: g.id })),
        );
      }
    }

    // Personer krysset bort i "Hvem er invitert" — kun personer i denne org-en godtas.
    const fjernedeIder = formData.getAll("fjernetPersonId").map(String);
    if (fjernedeIder.length > 0) {
      const gyldigePersoner = await db
        .select({ id: personer.id })
        .from(personer)
        .where(and(eq(personer.organisasjonId, organisasjonId), inArray(personer.id, fjernedeIder)));
      if (gyldigePersoner.length > 0) {
        await db
          .insert(arrangementUnntak)
          .values(gyldigePersoner.map((p) => ({ id: nyId(), arrangementId, personId: p.id })));
      }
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

  // E-postutsending må aldri kunne blokkere selve opprettelsen — egen try/catch
  // rundt hele varslingen, feil logges men gir aldri en feilmelding til brukeren.
  let epostSendt = 0;
  let epostMangler = 0;
  try {
    const roster = await hentInvitertRoster(arrangementId, organisasjonId);
    const host = (await headers()).get("host");
    const protokoll = host?.startsWith("localhost") ? "http" : "https";
    const delerNavn = delarrangementNavn.filter(Boolean).map((navn) => tilSetningsformat(navn.trim()));

    for (const person of roster) {
      if (!person.epost) {
        epostMangler++;
        continue;
      }
      const ok = await sendInvitasjonTilPerson(
        { organisasjonId, kortkode, tittel, stedNavn, tidspunkt, sluttTidspunkt, infotekst, svarfrist },
        person.id,
        delerNavn,
        protokoll,
        host,
      );
      if (ok) epostSendt++;
      else epostMangler++;
    }
  } catch (err) {
    console.error("opprettArrangement: varsling feilet", err);
    await loggHendelse("epost", err instanceof Error ? err.message : "Ukjent feil ved varsling", {
      arrangementId,
    });
  }

  // redirect() kaster internt (NEXT_REDIRECT) — må stå utenfor try/catch,
  // ellers fanges den som en feil og redirecten skjer aldri.
  redirect(`/i/${kortkode}?ny=1&epostSendt=${epostSendt}&epostMangler=${epostMangler}`);
}
