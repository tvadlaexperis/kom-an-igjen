import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { arrangementer, arrangementSporsmal, delarrangementer } from "@/db/schema";
import { RsvpSkjema } from "@/components/RsvpSkjema";
import { Kart } from "@/components/Kart";
import { SupportChat } from "@/components/SupportChat";
import { VaerBadge } from "@/components/VaerBadge";
import { IconCalendar, IconClock } from "@/components/icons";
import { forkortAdresse, mapsLenke } from "@/lib/geokoding";
import { hentKoordinat } from "@/lib/geokodingServer";
import { hentInvitertRoster } from "@/lib/inviterteRoster";
import { lesPersonToken } from "@/lib/personToken";
import { osloMidnatt, OSLO_TIDSSONE } from "@/lib/tidssone";
import { hentVaermelding } from "@/lib/vaermelding";

const dagFormat = new Intl.DateTimeFormat("nb-NO", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: OSLO_TIDSSONE,
});
const tidFormat = new Intl.DateTimeFormat("nb-NO", { hour: "2-digit", minute: "2-digit", timeZone: OSLO_TIDSSONE });

function formaterPeriode(start: Date, slutt: Date | null): string {
  const startTekst = `${dagFormat.format(start)} kl. ${tidFormat.format(start)}`;
  if (!slutt) return startTekst;

  const sammeDag = osloMidnatt(start).getTime() === osloMidnatt(slutt).getTime();
  if (sammeDag) return `${startTekst}–${tidFormat.format(slutt)}`;
  return `${startTekst} – ${dagFormat.format(slutt)} kl. ${tidFormat.format(slutt)}`;
}

type Props = {
  params: Promise<{ kortkode: string }>;
  searchParams: Promise<{ ny?: string; p?: string; epostSendt?: string; epostMangler?: string }>;
};

async function hentArrangement(kortkode: string) {
  try {
    const rader = await db
      .select()
      .from(arrangementer)
      .where(eq(arrangementer.kortkode, kortkode))
      .limit(1);
    return rader[0] ?? null;
  } catch (err) {
    console.error("hentArrangement failed", err);
    return undefined;
  }
}

export async function generateMetadata({ params }: Props) {
  const { kortkode } = await params;
  const arrangement = await hentArrangement(kortkode);
  if (!arrangement) return { title: "Kom´an" };
  return {
    title: arrangement.tittel,
    description: `Du er invitert til ${arrangement.tittel}. Svar på invitasjonen her.`,
    openGraph: {
      title: arrangement.tittel,
      description: `Du er invitert til ${arrangement.tittel}. Svar på invitasjonen her.`,
    },
  };
}

export default async function InvitasjonPage({ params, searchParams }: Props) {
  const { kortkode } = await params;
  const { ny, p, epostSendt, epostMangler } = await searchParams;
  const arrangement = await hentArrangement(kortkode);

  if (arrangement === undefined) {
    return (
      <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="text-lg font-semibold">Noe gikk galt</h1>
        <p className="text-sm text-foreground/60">
          Klarte ikke å hente arrangementet akkurat nå. Prøv å laste siden på nytt om litt.
        </p>
      </main>
    );
  }

  if (!arrangement) notFound();

  const [deler, invitertRoster, koordinat, sporsmal] = await Promise.all([
    db.select().from(delarrangementer).where(eq(delarrangementer.arrangementId, arrangement.id)),
    hentInvitertRoster(arrangement.id, arrangement.organisasjonId),
    hentKoordinat(arrangement),
    db
      .select({ id: arrangementSporsmal.id, tekst: arrangementSporsmal.tekst })
      .from(arrangementSporsmal)
      .where(eq(arrangementSporsmal.arrangementId, arrangement.id))
      .orderBy(asc(arrangementSporsmal.rekkefolge)),
  ]);
  const personerRoster = invitertRoster.map((p) => ({ id: p.id, navn: p.navn }));
  const vaer = koordinat ? await hentVaermelding(koordinat, arrangement.tidspunkt) : null;

  const forhandsvalgtPersonId = p ? lesPersonToken(p) : null;
  const forhandsvalgtPerson = forhandsvalgtPersonId
    ? (personerRoster.find((person) => person.id === forhandsvalgtPersonId) ?? null)
    : null;

  const na = new Date();
  const svarfristPassert = arrangement.svarfrist !== null && arrangement.svarfrist.getTime() < na.getTime();

  const sendtTall = Number(epostSendt ?? 0);
  const manglerTall = Number(epostMangler ?? 0);
  const bekreftelseTekst =
    sendtTall > 0
      ? `Arrangementet er opprettet, og varsling er sendt til ${sendtTall} ${sendtTall === 1 ? "person" : "personer"} på e-post.`
      : "Arrangementet er opprettet.";

  return (
    <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-10">
      {ny === "1" && (
        <div className="flex flex-col gap-2 rounded-xl bg-primary/10 px-4 py-3" role="status">
          <p className="text-sm font-medium text-primary">{bekreftelseTekst}</p>
          {manglerTall > 0 && (
            <p className="text-sm text-foreground/70">
              {manglerTall} {manglerTall === 1 ? "person mangler" : "personer mangler"} registrert e-post og fikk
              ikke varsel — bruk SMS-teksten på arrangørsiden for å nå dem også.
            </p>
          )}
          <Link href={`/a/${kortkode}`} className="text-sm font-medium text-primary underline">
            Gå til arrangørsiden →
          </Link>
        </div>
      )}

      <header className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold tracking-tight">{arrangement.tittel}</h1>
        <p className="text-sm text-foreground/60">
          {formaterPeriode(arrangement.tidspunkt, arrangement.sluttTidspunkt)}
        </p>
        <p className="flex items-center gap-3 text-sm text-foreground/60">
          <a
            href={mapsLenke(arrangement.stedNavn, koordinat)}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-foreground/30 underline-offset-2 transition-colors hover:text-foreground"
          >
            {forkortAdresse(arrangement.stedNavn)}
          </a>
          {vaer && <VaerBadge vaer={vaer} />}
        </p>
        <a
          href={`/i/${kortkode}/kalender`}
          className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary-hover/15"
        >
          <IconCalendar className="h-4 w-4" />
          Legg til i kalender
        </a>
      </header>

      {(arrangement.infotekst ||
        (arrangement.allergener?.length ?? 0) > 0 ||
        (arrangement.svarfrist && !svarfristPassert)) && (
        <section aria-labelledby="info-heading" className="rounded-2xl bg-surface p-5">
          <h2 id="info-heading" className="sr-only">
            Om arrangementet
          </h2>
          {arrangement.infotekst && (
            <p className="whitespace-pre-line text-sm text-foreground/80">
              {arrangement.infotekst}
            </p>
          )}
          {arrangement.allergener && arrangement.allergener.length > 0 && (
            <ul
              className={`flex flex-wrap gap-2 ${arrangement.infotekst ? "mt-4" : ""}`}
              aria-label="Allergivarsler"
            >
              {arrangement.allergener.map((a) => (
                <li
                  key={a}
                  className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
                >
                  {a}
                </li>
              ))}
            </ul>
          )}
          {arrangement.svarfrist && !svarfristPassert && (
            <p
              className={`flex items-center gap-1.5 text-sm font-medium text-primary ${
                arrangement.infotekst || (arrangement.allergener?.length ?? 0) > 0 ? "mt-4" : ""
              }`}
            >
              <IconClock className="h-4 w-4" />
              Svar innen {formaterPeriode(arrangement.svarfrist, null)}
            </p>
          )}
        </section>
      )}

      {koordinat && (
        <div id="kart">
          <Kart lat={koordinat.lat} lon={koordinat.lon} stedNavn={arrangement.stedNavn} />
        </div>
      )}

      {deler.length > 0 && (
        <section aria-labelledby="deler-heading" className="rounded-2xl bg-surface p-5">
          <h2 id="deler-heading" className="text-base font-semibold">
            Program
          </h2>
          <ul className="mt-3 flex flex-col gap-3">
            {deler.map((del) => (
              <li key={del.id} className="rounded-xl bg-background p-3">
                <p className="font-medium">{del.navn}</p>
                <p className="text-sm text-foreground/60">
                  {formaterPeriode(del.tidspunkt, del.sluttTidspunkt)}
                </p>
                {del.stedNavn && (
                  <p className="text-sm text-foreground/60">
                    <a
                      href={mapsLenke(
                        del.stedNavn,
                        del.stedLat !== null && del.stedLng !== null
                          ? { lat: del.stedLat, lon: del.stedLng }
                          : null,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline decoration-foreground/30 underline-offset-2 transition-colors hover:text-foreground"
                    >
                      {forkortAdresse(del.stedNavn)}
                    </a>
                  </p>
                )}
                {del.matservering && (
                  <p className="text-sm text-foreground/60">
                    Matservering{del.matType ? `: ${del.matType}` : ""}
                  </p>
                )}
                <a
                  href={`/i/${kortkode}/kalender?del=${del.id}`}
                  className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary-hover/15"
                >
                  <IconCalendar className="h-3.5 w-3.5" />
                  Legg til i kalender
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {svarfristPassert ? (
        <section className="flex flex-col items-center gap-2 rounded-2xl bg-surface p-6 text-center">
          <h2 className="text-base font-semibold">Påmeldingsfristen er passert</h2>
          <p className="text-sm text-foreground/60">
            Svarfristen var {formaterPeriode(arrangement.svarfrist ?? na, null)}. Ta kontakt med arrangøren hvis du
            likevel ønsker å melde deg på.
          </p>
        </section>
      ) : (
        <RsvpSkjema
          kortkode={kortkode}
          arrangementTittel={arrangement.tittel}
          personer={personerRoster}
          deler={deler}
          sporsmal={sporsmal}
          sporOmKjoring={arrangement.sporOmKjoring}
          forhandsvalgtPerson={forhandsvalgtPerson}
          harKart={koordinat !== null}
          stedNavn={arrangement.stedNavn}
        />
      )}

      {forhandsvalgtPerson && <SupportChat personToken={p} />}
    </main>
  );
}
