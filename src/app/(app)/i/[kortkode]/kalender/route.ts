import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { arrangementer, delarrangementer } from "@/db/schema";
import { genererIcs, tilFilnavn } from "@/lib/ics";

type Props = { params: Promise<{ kortkode: string }> };

// Genererer en .ics-fil for hele arrangementet, eller for én enkelt
// programpost via ?del=<id>. text/calendar-responsen trigger iOS/Android/
// desktop-kalenderens "Legg til"-dialog direkte — ingen klient-JS involvert.
export async function GET(request: Request, { params }: Props) {
  const { kortkode } = await params;
  const delId = new URL(request.url).searchParams.get("del");

  try {
    const [arrangement] = await db
      .select()
      .from(arrangementer)
      .where(eq(arrangementer.kortkode, kortkode))
      .limit(1);
    if (!arrangement) return new Response("Fant ikke arrangementet.", { status: 404 });

    const host = request.headers.get("host");
    const protokoll = host?.startsWith("localhost") ? "http" : "https";
    const deltakerlenke = `${protokoll}://${host}/i/${kortkode}`;

    let tittel = arrangement.tittel;
    let start = arrangement.tidspunkt;
    let slutt = arrangement.sluttTidspunkt;
    let sted: string | null = arrangement.stedNavn;
    let beskrivelse: string | null = arrangement.infotekst;

    if (delId) {
      const [del] = await db
        .select()
        .from(delarrangementer)
        .where(and(eq(delarrangementer.id, delId), eq(delarrangementer.arrangementId, arrangement.id)))
        .limit(1);
      if (!del) return new Response("Fant ikke programposten.", { status: 404 });

      tittel = `${arrangement.tittel} – ${del.navn}`;
      start = del.tidspunkt;
      slutt = del.sluttTidspunkt;
      sted = del.stedNavn ?? arrangement.stedNavn;
      beskrivelse = del.matservering ? `Matservering${del.matType ? `: ${del.matType}` : ""}` : null;
    }

    const ics = genererIcs({
      uid: delId ?? arrangement.id,
      tittel,
      start,
      slutt: slutt ?? new Date(start.getTime() + 60 * 60 * 1000),
      sted,
      beskrivelse,
      url: deltakerlenke,
    });

    return new Response(ics, {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="${tilFilnavn(tittel)}.ics"`,
      },
    });
  } catch (err) {
    console.error("kalender-ics failed", err);
    return new Response("Klarte ikke å generere kalenderfilen akkurat nå.", { status: 500 });
  }
}
