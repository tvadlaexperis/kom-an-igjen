import { Kart } from "@/components/Kart";
import { VaerBadge } from "@/components/VaerBadge";
import { IconCalendar, IconClock } from "@/components/icons";
import { forkortAdresse, mapsLenke, type Koordinat } from "@/lib/geokoding";
import { osloMidnatt, OSLO_TIDSSONE } from "@/lib/tidssone";
import type { Vaermelding } from "@/lib/vaermelding";

const dagFormat = new Intl.DateTimeFormat("nb-NO", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: OSLO_TIDSSONE,
});
const tidFormat = new Intl.DateTimeFormat("nb-NO", { hour: "2-digit", minute: "2-digit", timeZone: OSLO_TIDSSONE });

export function formaterPeriode(start: Date, slutt: Date | null): string {
  const startTekst = `${dagFormat.format(start)} kl. ${tidFormat.format(start)}`;
  if (!slutt) return startTekst;

  const sammeDag = osloMidnatt(start).getTime() === osloMidnatt(slutt).getTime();
  if (sammeDag) return `${startTekst}–${tidFormat.format(slutt)}`;
  return `${startTekst} – ${dagFormat.format(slutt)} kl. ${tidFormat.format(slutt)}`;
}

type Del = {
  id: string;
  navn: string;
  tidspunkt: Date;
  sluttTidspunkt: Date | null;
  stedNavn: string | null;
  stedLat: number | null;
  stedLng: number | null;
  matservering: boolean;
  matType: string | null;
};

// Selve gjeste-visningen av en invitasjon (kart/program/infoboks) — delt mellom den
// offentlige invitasjonssiden (/i/[kortkode]) og arrangørsidens Forhåndsvis-modal
// (ForhandsvisningModal.tsx), slik at "hvordan ser dette ut for gjesten" ikke driver
// ut av sync to steder. RSVP-wizard og support-chat er bevisst IKKE med her —
// forhåndsvisningen skal aldri kunne sende inn ekte svar-data.
export function InvitasjonsInnhold({
  kortkode,
  arrangement,
  deler,
  koordinat,
  vaer,
}: {
  kortkode: string;
  arrangement: {
    tittel: string;
    tidspunkt: Date;
    sluttTidspunkt: Date | null;
    stedNavn: string;
    infotekst: string | null;
    allergener: string[] | null;
    svarfrist: Date | null;
  };
  deler: Del[];
  koordinat: Koordinat | null;
  vaer: Vaermelding | null;
}) {
  const svarfristPassert = arrangement.svarfrist !== null && arrangement.svarfrist.getTime() < new Date().getTime();

  return (
    <>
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
        {arrangement.svarfrist && !svarfristPassert && (
          <p className="flex items-center gap-1.5 text-xs text-foreground/50">
            <IconClock className="h-3.5 w-3.5" />
            Svar innen {formaterPeriode(arrangement.svarfrist, null)}
          </p>
        )}
        <a
          href={`/i/${kortkode}/kalender`}
          className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary-hover/15"
        >
          <IconCalendar className="h-4 w-4" />
          Legg til i kalender
        </a>
      </header>

      {(arrangement.infotekst || (arrangement.allergener?.length ?? 0) > 0) && (
        <section aria-labelledby="info-heading" className="rounded-2xl bg-surface p-5">
          <h2 id="info-heading" className="sr-only">
            Om arrangementet
          </h2>
          {arrangement.infotekst && (
            <p className="whitespace-pre-line text-sm text-foreground/80">{arrangement.infotekst}</p>
          )}
          {arrangement.allergener && arrangement.allergener.length > 0 && (
            <ul
              className={`flex flex-wrap gap-2 ${arrangement.infotekst ? "mt-4" : ""}`}
              aria-label="Allergivarsler"
            >
              {arrangement.allergener.map((a) => (
                <li key={a} className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                  {a}
                </li>
              ))}
            </ul>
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
                <p className="text-sm text-foreground/60">{formaterPeriode(del.tidspunkt, del.sluttTidspunkt)}</p>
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
    </>
  );
}
