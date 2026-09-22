import { and, eq, gt } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { arrangementer, arrangementSvar, personer } from "@/db/schema";
import { hentKoordinat } from "@/lib/geokodingServer";
import { loggHendelse } from "@/lib/helsesjekk";
import { hentInvitertRoster } from "@/lib/inviterteRoster";
import { sendEpost } from "@/lib/epost";
import { lagPaminnelseEpost, lagPurremailEpost } from "@/lib/invitasjonstekst";
import { lagPersonToken } from "@/lib/personToken";
import { osloMidnatt } from "@/lib/tidssone";
import { hentVaermelding } from "@/lib/vaermelding";

type Arrangement = typeof arrangementer.$inferSelect;

const ENDAG_MS = 24 * 60 * 60 * 1000;

// "Dagen før" regnet i norsk kalenderdag, ikke løpende 24-timersvindu — et arrangement
// kl. 08:00 skal fortsatt trigge påminnelsen morgenen før, selv om cronen kjører kl. 06:00 UTC.
function erEnDagFor(malDato: Date): boolean {
  return osloMidnatt(malDato).getTime() - osloMidnatt(new Date()).getTime() === ENDAG_MS;
}

// Purremail til alle i det inviterte rosteret som verken har svart "ja"/"nei"/"kanskje" på
// arrangementet, og som er verifiserte med registrert e-post (samme filter-kombinasjon som
// gjestelisten på arrangørsiden). purremailSendt settes uansett hvor mange faktisk lyktes —
// se lagPurremailEpost/plan for begrunnelse (unngår daglig re-forsøk til hele lista).
async function sendPurremail(arrangement: Arrangement, protokoll: string, host: string | null): Promise<number> {
  if (!arrangement.svarfrist) return 0;

  const [roster, besvarte] = await Promise.all([
    hentInvitertRoster(arrangement.id, arrangement.organisasjonId),
    db
      .select({ personId: arrangementSvar.personId })
      .from(arrangementSvar)
      .where(eq(arrangementSvar.arrangementId, arrangement.id)),
  ]);
  const besvarteIder = new Set(besvarte.map((b) => b.personId));
  const mottakere = roster.filter((p) => p.verified && p.epost && !besvarteIder.has(p.id));

  for (const person of mottakere) {
    const lenke = `${protokoll}://${host}/i/${arrangement.kortkode}?p=${lagPersonToken(person.id)}`;
    const { emne, tekst, html } = lagPurremailEpost({
      navn: person.navn,
      tittel: arrangement.tittel,
      lenke,
      svarfrist: arrangement.svarfrist,
    });
    await sendEpost({ til: person.epost!, emne, tekst, html });
  }

  await db.update(arrangementer).set({ purremailSendt: new Date() }).where(eq(arrangementer.id, arrangement.id));
  return mottakere.length;
}

// Påminnelse dagen før til alle som har svart "ja", verifisert med registrert e-post.
// Kjøring-oversikten (sjåfører med plass / trenger skyss) hentes fra de samme verifiserte
// "ja"-svarene, kun tatt med hvis arrangementet faktisk spør om kjøring.
async function sendPaminnelse(arrangement: Arrangement, protokoll: string, host: string | null): Promise<number> {
  const jaSvar = await db
    .select({
      personId: personer.id,
      navn: personer.navn,
      epost: personer.epost,
      verified: personer.verified,
      kjoring: arrangementSvar.kjoring,
      kjoringPlasser: arrangementSvar.kjoringPlasser,
    })
    .from(arrangementSvar)
    .innerJoin(personer, eq(arrangementSvar.personId, personer.id))
    .where(and(eq(arrangementSvar.arrangementId, arrangement.id), eq(arrangementSvar.status, "ja")));

  const verifiserte = jaSvar.filter((s) => s.verified);
  const mottakere = verifiserte.filter((s) => s.epost);
  if (mottakere.length === 0) return 0;

  const sjaforer = arrangement.sporOmKjoring
    ? verifiserte
        .filter((s) => s.kjoring === "kjorer_med_plass" && s.kjoringPlasser)
        .map((s) => ({ navn: s.navn, plasser: s.kjoringPlasser! }))
    : [];
  const trengerSkyss = arrangement.sporOmKjoring
    ? verifiserte.filter((s) => s.kjoring === "trenger_skyss").map((s) => s.navn)
    : [];

  const koordinat = await hentKoordinat(arrangement);
  const vaermelding = koordinat ? await hentVaermelding(koordinat, arrangement.tidspunkt) : null;
  const antallPameldte = verifiserte.length;

  for (const person of mottakere) {
    const lenke = `${protokoll}://${host}/i/${arrangement.kortkode}?p=${lagPersonToken(person.personId)}`;
    const { emne, tekst, html } = lagPaminnelseEpost({
      navn: person.navn,
      tittel: arrangement.tittel,
      stedNavn: arrangement.stedNavn,
      periode: { tidspunkt: arrangement.tidspunkt, sluttTidspunkt: arrangement.sluttTidspunkt },
      vaermelding,
      antallPameldte,
      lenke,
      sjaforer,
      trengerSkyss,
    });
    await sendEpost({ til: person.epost!, emne, tekst, html });
  }

  await db.update(arrangementer).set({ paminnelseSendt: new Date() }).where(eq(arrangementer.id, arrangement.id));
  return mottakere.length;
}

// Daglig Vercel Cron-jobb (jf. vercel.json) — eneste vei til å trigge tidsbaserte
// e-poster (purremail dagen før svarfrist, påminnelse dagen før arrangementet), siden
// disse ikke kan henge på noen brukerhandling. Vercel legger automatisk ved
// Authorization: Bearer <CRON_SECRET> på selve cron-kallet.
export async function GET(request: Request) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const host = (await headers()).get("host");
  const protokoll = host?.startsWith("localhost") ? "http" : "https";

  const kommendeArrangementer = await db.select().from(arrangementer).where(gt(arrangementer.tidspunkt, new Date()));

  let purremailTall = 0;
  let paminnelseTall = 0;

  // Feil på ett arrangement må ikke stoppe resten av jobben.
  for (const arrangement of kommendeArrangementer) {
    if (arrangement.svarfrist && !arrangement.purremailSendt && erEnDagFor(arrangement.svarfrist)) {
      try {
        purremailTall += await sendPurremail(arrangement, protokoll, host);
      } catch (err) {
        console.error("cron: purremail feilet", arrangement.id, err);
        await loggHendelse("epost", err instanceof Error ? err.message : "Ukjent feil ved purremail", {
          arrangementId: arrangement.id,
        });
      }
    }

    if (!arrangement.paminnelseSendt && erEnDagFor(arrangement.tidspunkt)) {
      try {
        paminnelseTall += await sendPaminnelse(arrangement, protokoll, host);
      } catch (err) {
        console.error("cron: påminnelse feilet", arrangement.id, err);
        await loggHendelse("epost", err instanceof Error ? err.message : "Ukjent feil ved påminnelse", {
          arrangementId: arrangement.id,
        });
      }
    }
  }

  return Response.json({ purremailTall, paminnelseTall });
}
