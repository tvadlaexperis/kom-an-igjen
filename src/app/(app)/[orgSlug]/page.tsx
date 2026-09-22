import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { arrangementer, arrangementSvar, delarrangementer, organisasjoner, personer } from "@/db/schema";
import { fullforRegistrering, hentMinePasskeyer, startRegistrering } from "@/app/(app)/[orgSlug]/passkey/actions";
import { harOrgSesjon, hentOrgPersonFraSesjon } from "@/lib/orgSesjon";
import { IconCalendar, IconCar, IconChevronDown, IconMapPin } from "@/components/icons";
import { OrgLoggInn } from "@/components/OrgLoggInn";
import { OrgHeader } from "@/components/OrgHeader";
import { PasskeyOppfordringModal } from "@/components/PasskeyOppfordringModal";
import { VisstetDuAtBoks } from "@/components/VisstetDuAtBoks";
import { osloMidnatt, OSLO_TIDSSONE } from "@/lib/tidssone";

// Kun navngitte (magic-link/passkey) økter skal noensinne se
// passkey-oppfordringen — hentOrgPersonFraSesjon() returnerer null for
// BÅDE anonyme besøkende OG passord-økter, så én sjekk dekker begge.
// Se validated-roaming-falcon.md constraint #4 ("aldri biometri-registrering
// på en økt fra det delte passordet").
const ORG_PASSKEY_AVVIST_KEY = "koman-org-passkey-avvist";

const dagFormat = new Intl.DateTimeFormat("nb-NO", { day: "numeric", month: "long", timeZone: OSLO_TIDSSONE });
const tidFormat = new Intl.DateTimeFormat("nb-NO", { hour: "2-digit", minute: "2-digit", timeZone: OSLO_TIDSSONE });

type Props = { params: Promise<{ orgSlug: string }> };

function dagerTil(mal: Date, na: Date): number {
  const enDag = 1000 * 60 * 60 * 24;
  return Math.round((osloMidnatt(mal).getTime() - osloMidnatt(na).getTime()) / enDag);
}

function statusEtikett(dager: number): string {
  if (dager === 0) return "I dag";
  if (dager === 1) return "I morgen";
  return `Om ${dager} dager`;
}

// Nominatim-adresser er ofte lange kommaseparerte lister (gate, bydel, kommune,
// fylke, postnr, land) — vis kun husnummeret (hvis adressen starter med ett) og
// de to første stedsnavnene, resten er støy i en kompakt oversiktsliste.
function kortAdresse(stedNavn: string): string {
  const deler = stedNavn.split(",").map((d) => d.trim());
  const harHusnummer = /^\d+$/.test(deler[0]);
  return deler.slice(0, harHusnummer ? 3 : 2).join(", ");
}

export default async function OrganisasjonSide({ params }: Props) {
  const { orgSlug } = await params;

  const rader = await db
    .select()
    .from(organisasjoner)
    .where(eq(organisasjoner.slug, orgSlug))
    .limit(1);
  const organisasjon = rader[0];
  if (!organisasjon) notFound();

  const innlogget = await harOrgSesjon(organisasjon.id);

  if (!innlogget) {
    return (
      <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-5 pt-6 pb-10">
        <OrgLoggInn orgSlug={orgSlug} orgNavn={organisasjon.navn} />
      </main>
    );
  }

  const orgPerson = await hentOrgPersonFraSesjon();

  const [alleArrangementer, roster, alleSvar, alleDeler, minePasskeyer] = await Promise.all([
    db
      .select()
      .from(arrangementer)
      .where(eq(arrangementer.organisasjonId, organisasjon.id)),
    db.select({ id: personer.id }).from(personer).where(eq(personer.organisasjonId, organisasjon.id)),
    db
      .select({ arrangementId: arrangementSvar.arrangementId, status: arrangementSvar.status })
      .from(arrangementSvar)
      .innerJoin(personer, eq(arrangementSvar.personId, personer.id))
      .where(and(eq(personer.organisasjonId, organisasjon.id), eq(personer.verified, true))),
    db
      .select({ arrangementId: delarrangementer.arrangementId, matservering: delarrangementer.matservering })
      .from(delarrangementer)
      .innerJoin(arrangementer, eq(delarrangementer.arrangementId, arrangementer.id))
      .where(eq(arrangementer.organisasjonId, organisasjon.id)),
    orgPerson ? hentMinePasskeyer() : Promise.resolve([]),
  ]);

  const svarPerArrangement = new Map<string, { ja: number; kanskje: number; nei: number }>();
  for (const s of alleSvar) {
    const tellinger = svarPerArrangement.get(s.arrangementId) ?? { ja: 0, kanskje: 0, nei: 0 };
    if (s.status === "ja") tellinger.ja += 1;
    else if (s.status === "kanskje") tellinger.kanskje += 1;
    else if (s.status === "nei") tellinger.nei += 1;
    svarPerArrangement.set(s.arrangementId, tellinger);
  }

  const programPerArrangement = new Map<string, { antall: number; harMatservering: boolean }>();
  for (const d of alleDeler) {
    const info = programPerArrangement.get(d.arrangementId) ?? { antall: 0, harMatservering: false };
    info.antall += 1;
    if (d.matservering) info.harMatservering = true;
    programPerArrangement.set(d.arrangementId, info);
  }

  const na = new Date();
  const sortert = [...alleArrangementer].sort((a, b) => a.tidspunkt.getTime() - b.tidspunkt.getTime());
  const kommende = sortert.filter((a) => (a.sluttTidspunkt ?? a.tidspunkt).getTime() >= na.getTime());
  const tidligere = [...sortert]
    .filter((a) => (a.sluttTidspunkt ?? a.tidspunkt).getTime() < na.getTime())
    .reverse();

  function arrangementKort(a: (typeof sortert)[number]) {
    const tellinger = svarPerArrangement.get(a.id);
    const program = programPerArrangement.get(a.id);
    const totaltSvart = (tellinger?.ja ?? 0) + (tellinger?.kanskje ?? 0) + (tellinger?.nei ?? 0);

    return (
      <li key={a.id}>
        <Link
          href={`/a/${a.kortkode}`}
          className="flex items-center gap-3 px-5 py-5 outline-none transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary md:gap-4"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary md:h-11 md:w-11">
            <IconCalendar className="h-4 w-4 md:h-5 md:w-5" />
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium">{a.tittel}</p>
              <span className="hidden shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary md:inline-flex">
                {statusEtikett(dagerTil(a.tidspunkt, na))}
              </span>
            </div>

            <div className="mt-1 flex flex-col gap-1 md:flex-row md:items-center md:justify-between md:gap-6">
              <div className="min-w-0">
                <p className="text-sm text-foreground/60">
                  {dagFormat.format(a.tidspunkt)} kl. {tidFormat.format(a.tidspunkt)}
                </p>
                {a.stedNavn && (
                  <p className="mt-0.5 flex items-center gap-1 text-sm text-foreground/60">
                    <IconMapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{kortAdresse(a.stedNavn)}</span>
                  </p>
                )}
              </div>

              <div className="mt-2 flex flex-col items-start gap-1.5 md:mt-0 md:shrink-0 md:items-end">
                {(a.sporOmKjoring || (program && program.antall > 0)) && (
                  <div className="flex flex-wrap gap-1.5 md:justify-end">
                    {a.sporOmKjoring && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                        <IconCar className="h-3 w-3" />
                        Kjøring
                      </span>
                    )}
                    {program && program.antall > 0 && (
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                        {program.antall} {program.antall === 1 ? "programpost" : "programposter"}
                      </span>
                    )}
                    {program?.harMatservering && (
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                        Matservering
                      </span>
                    )}
                  </div>
                )}

                <p className="text-xs font-medium text-foreground/50">
                  {totaltSvart === 0
                    ? "Ingen har svart ennå"
                    : [
                        tellinger!.ja > 0 ? `${tellinger!.ja} kommer` : null,
                        tellinger!.kanskje > 0 ? `${tellinger!.kanskje} kommer kanskje` : null,
                        tellinger!.nei > 0 ? `${tellinger!.nei} kommer ikke` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                </p>
              </div>
            </div>
          </div>
        </Link>
      </li>
    );
  }

  function historikkKort(a: (typeof sortert)[number]) {
    const tellinger = svarPerArrangement.get(a.id);
    return (
      <li key={a.id}>
        <Link
          href={`/a/${a.kortkode}`}
          className="block py-3 outline-none focus-visible:outline-2 focus-visible:outline-primary"
        >
          <p className="font-medium text-foreground/70">{a.tittel}</p>
          <p className="mt-1 text-sm text-foreground/50">
            {dagFormat.format(a.tidspunkt)} · {a.stedNavn}
            {tellinger && tellinger.ja > 0 ? ` · ${tellinger.ja} kom` : ""}
          </p>
        </Link>
      </li>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-16 md:max-w-5xl" id="main">
      <OrgHeader orgSlug={orgSlug} orgNavn={organisasjon.navn} antallMedlemmer={roster.length} />

      <section aria-label="Arrangementer" className="overflow-hidden rounded-2xl bg-surface">
        {kommende.length === 0 ? (
          <p className="p-5 text-sm text-foreground/50">Ingen kommende arrangementer — opprett det første over.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">{kommende.map(arrangementKort)}</ul>
        )}
      </section>

      {tidligere.length > 0 && (
        <details className="group rounded-2xl bg-surface p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between text-base font-semibold outline-none [&::-webkit-details-marker]:hidden">
            Historikk ({tidligere.length})
            <IconChevronDown className="h-4 w-4 text-foreground/50 transition-transform group-open:rotate-180" />
          </summary>
          <ul className="mt-3 flex flex-col divide-y divide-border">
            {tidligere.map(historikkKort)}
          </ul>
        </details>
      )}

      <VisstetDuAtBoks orgSlug={orgSlug} />

      {orgPerson && (
        <PasskeyOppfordringModal
          harPasskeys={minePasskeyer.length > 0}
          actions={{ startRegistrering, fullforRegistrering }}
          avvistKey={ORG_PASSKEY_AVVIST_KEY}
        />
      )}
    </main>
  );
}
