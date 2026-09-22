import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { db } from "@/db";
import {
  arrangementer,
  arrangementGrupper,
  arrangementSporsmal,
  arrangementSvar,
  delarrangementer,
  grupper,
  organisasjoner,
  personer,
  sporsmalSvar,
  svar,
  svarStatus,
} from "@/db/schema";
import { IconAllergi, IconCar, IconClock, IconHitchhike, IconQuestion } from "@/components/icons";
import { AvvisGjestKnapp } from "@/components/AvvisGjestKnapp";
import { ForhandsvisningModal } from "@/components/ForhandsvisningModal";
import { GjesteFilterListe } from "@/components/GjesteFilterListe";
import { HoverLabel } from "@/components/HoverLabel";
import { InfoKnapp } from "@/components/InfoKnapp";
import { InfoTooltip } from "@/components/InfoTooltip";
import { KopierLenkeKnapp } from "@/components/KopierLenkeKnapp";
import { KopierTekstboks } from "@/components/KopierTekstboks";
import { RedigerModal } from "@/components/RedigerModal";
import { ResendInvitasjonKnapp } from "@/components/ResendInvitasjonKnapp";
import { PurrKnapp } from "@/components/PurrKnapp";
import { VaerBadge } from "@/components/VaerBadge";
import { normaliserAllergi } from "@/lib/allergi";
import { forkortAdresse, mapsLenke } from "@/lib/geokoding";
import { hentKoordinat } from "@/lib/geokodingServer";
import { hentInvitertRoster } from "@/lib/inviterteRoster";
import { lagInvitasjonsSms } from "@/lib/invitasjonstekst";
import { harOrgSesjon } from "@/lib/orgSesjon";
import { lagPersonToken } from "@/lib/personToken";
import { OSLO_TIDSSONE } from "@/lib/tidssone";
import { hentVaermelding } from "@/lib/vaermelding";
import { OrgLoggInn } from "@/components/OrgLoggInn";
import { godkjennPerson } from "./actions";

const cardClass = "rounded-2xl bg-surface p-5";

const svarfristDagFormat = new Intl.DateTimeFormat("nb-NO", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: OSLO_TIDSSONE,
});
const svarfristTidFormat = new Intl.DateTimeFormat("nb-NO", { hour: "2-digit", minute: "2-digit", timeZone: OSLO_TIDSSONE });

function formaterSvarfrist(dato: Date): string {
  return `${svarfristDagFormat.format(dato)} kl. ${svarfristTidFormat.format(dato)}`;
}

const STATUS_LABEL: Record<(typeof svarStatus)[number], string> = {
  ja: "Kommer",
  kanskje: "Kommer kanskje",
  nei: "Kommer ikke",
};

const STATUS_REKKEFOLGE: Record<(typeof svarStatus)[number], number> = { ja: 0, kanskje: 1, nei: 3 };

type Props = { params: Promise<{ kortkode: string }> };

export default async function ArrangorSide({ params }: Props) {
  const { kortkode } = await params;

  const rader = await db
    .select({ arrangement: arrangementer, organisasjon: organisasjoner })
    .from(arrangementer)
    .innerJoin(organisasjoner, eq(arrangementer.organisasjonId, organisasjoner.id))
    .where(eq(arrangementer.kortkode, kortkode))
    .limit(1);
  const rad = rader[0];
  if (!rad) notFound();
  const { arrangement, organisasjon } = rad;

  const innlogget = await harOrgSesjon(organisasjon.id);
  if (!innlogget) {
    return (
      <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-5 pt-6 pb-10">
        <OrgLoggInn orgSlug={organisasjon.slug} orgNavn={organisasjon.navn} neste={`/a/${kortkode}`} />
      </main>
    );
  }

  const [
    deler,
    gjester,
    orgGrupper,
    inviterteGruppeIder,
    invitertRoster,
    alleSvarRader,
    alleOverordnetSvarRader,
    sporsmalRader,
    alleSporsmalSvarRader,
  ] = await Promise.all([
      db.select().from(delarrangementer).where(eq(delarrangementer.arrangementId, arrangement.id)),
      db.select().from(personer).where(eq(personer.organisasjonId, arrangement.organisasjonId)),
      db.select({ id: grupper.id, navn: grupper.navn }).from(grupper).where(eq(grupper.organisasjonId, arrangement.organisasjonId)),
      db
        .select({ gruppeId: arrangementGrupper.gruppeId })
        .from(arrangementGrupper)
        .where(eq(arrangementGrupper.arrangementId, arrangement.id)),
      hentInvitertRoster(arrangement.id, arrangement.organisasjonId),
      db
        .select({ personId: svar.personId, delarrangementId: svar.delarrangementId, status: svar.status })
        .from(svar)
        .innerJoin(personer, eq(svar.personId, personer.id))
        .where(and(eq(personer.organisasjonId, arrangement.organisasjonId), eq(personer.verified, true))),
      db
        .select({
          personId: arrangementSvar.personId,
          status: arrangementSvar.status,
          kjoring: arrangementSvar.kjoring,
          kjoringPlasser: arrangementSvar.kjoringPlasser,
          kommentar: arrangementSvar.kommentar,
        })
        .from(arrangementSvar)
        .innerJoin(personer, eq(arrangementSvar.personId, personer.id))
        .where(
          and(
            eq(arrangementSvar.arrangementId, arrangement.id),
            eq(personer.organisasjonId, arrangement.organisasjonId),
            eq(personer.verified, true),
          ),
        ),
      db
        .select({ id: arrangementSporsmal.id, tekst: arrangementSporsmal.tekst, rekkefolge: arrangementSporsmal.rekkefolge })
        .from(arrangementSporsmal)
        .where(eq(arrangementSporsmal.arrangementId, arrangement.id)),
      db
        .select({ personId: sporsmalSvar.personId, sporsmalId: sporsmalSvar.sporsmalId, svar: sporsmalSvar.svar })
        .from(sporsmalSvar)
        .innerJoin(personer, eq(sporsmalSvar.personId, personer.id))
        .innerJoin(arrangementSporsmal, eq(sporsmalSvar.sporsmalId, arrangementSporsmal.id))
        .where(
          and(
            eq(arrangementSporsmal.arrangementId, arrangement.id),
            eq(personer.organisasjonId, arrangement.organisasjonId),
            eq(personer.verified, true),
          ),
        ),
    ]);

  // grupperForGodkjenning er alle org-grupper — brukes av RedigerModal, der admin
  // velger hvilke grupper som skal inviteres til selve arrangementet.
  const grupperForGodkjenning = [...orgGrupper].sort((a, b) => a.navn.localeCompare(b.navn, "nb"));
  const orgGruppeNavnPerId = new Map(orgGrupper.map((g) => [g.id, g.navn]));
  const inviterteGruppeNavn = inviterteGruppeIder
    .map((g) => orgGruppeNavnPerId.get(g.gruppeId))
    .filter((navn): navn is string => Boolean(navn))
    .sort((a, b) => a.localeCompare(b, "nb"));
  // Godkjenningskøens gruppevalg er derimot begrenset til gruppen(e) faktisk
  // invitert til DETTE arrangementet (hele org hvis arrangementet ikke er
  // gruppeavgrenset) — en selvregistrert gjest skal ikke kunne plasseres i en
  // vilkårlig, urelatert gruppe ved godkjenning.
  const inviterteGruppeIdSet = new Set(inviterteGruppeIder.map((g) => g.gruppeId));
  const grupperForGodkjenningsko =
    inviterteGruppeIdSet.size > 0
      ? grupperForGodkjenning.filter((g) => inviterteGruppeIdSet.has(g.id))
      : grupperForGodkjenning;
  const invitertIds = new Set(invitertRoster.map((p) => p.id));
  const godkjenteGjester = gjester.filter((g) => g.verified && invitertIds.has(g.id));
  const ventendeGjester = gjester.filter((g) => !g.verified);
  const alleSvar = alleSvarRader.filter((s) => invitertIds.has(s.personId));
  const alleOverordnetSvar = alleOverordnetSvarRader.filter((s) => invitertIds.has(s.personId));
  const sporsmal = [...sporsmalRader].sort((a, b) => a.rekkefolge - b.rekkefolge);
  const alleSporsmalSvar = alleSporsmalSvarRader.filter((s) => invitertIds.has(s.personId));
  const navnPerPersonId = new Map(gjester.map((g) => [g.id, g.navn]));

  const overordnetStatusPerPerson = new Map(alleOverordnetSvar.map((s) => [s.personId, s.status]));
  const gjesteGrupper = [
    { status: "ja" as const, tittel: "Kommer", farge: "positiv" as const },
    { status: "kanskje" as const, tittel: "Kommer kanskje", farge: "advarsel" as const },
    { status: "nei" as const, tittel: "Kommer ikke", farge: "negativ" as const },
  ].map((gruppe) => ({
    ...gruppe,
    gjester: godkjenteGjester.filter((g) => overordnetStatusPerPerson.get(g.id) === gruppe.status),
  }));
  const harIkkeSvart = godkjenteGjester.filter((g) => !overordnetStatusPerPerson.has(g.id));

  const sorterteGodkjenteGjester = [...godkjenteGjester].sort((a, b) => {
    const sa = overordnetStatusPerPerson.get(a.id);
    const sb = overordnetStatusPerPerson.get(b.id);
    const ra = sa ? STATUS_REKKEFOLGE[sa] : 2;
    const rb = sb ? STATUS_REKKEFOLGE[sb] : 2;
    return ra - rb;
  });

  const kjoringPerPerson = new Map(alleOverordnetSvar.map((s) => [s.personId, s]));
  const sjafører = godkjenteGjester
    .map((g) => ({ gjest: g, kjoring: kjoringPerPerson.get(g.id) }))
    .filter(
      (r): r is { gjest: (typeof godkjenteGjester)[number]; kjoring: NonNullable<(typeof r)["kjoring"]> } =>
        r.kjoring?.kjoring === "kjorer_med_plass" || r.kjoring?.kjoring === "kjorer_uten_plass",
    );
  const haikere = godkjenteGjester.filter((g) => kjoringPerPerson.get(g.id)?.kjoring === "trenger_skyss");
  const totaltLedigePlasser = sjafører.reduce((sum, s) => sum + (s.kjoring.kjoringPlasser ?? 0), 0);

  const navnPerPerson = new Map(godkjenteGjester.map((g) => [g.id, g.navn]));
  const kommentarer = alleOverordnetSvar
    .filter((s) => s.kommentar?.trim() && navnPerPerson.has(s.personId))
    .map((s) => ({ navn: navnPerPerson.get(s.personId)!, kommentar: s.kommentar!.trim() }));

  const allergiOversikt = new Map<string, string[]>();
  for (const g of godkjenteGjester) {
    for (const a of g.allergier) {
      const normalisert = normaliserAllergi(a);
      if (!normalisert) continue;
      const navnListe = allergiOversikt.get(normalisert) ?? [];
      navnListe.push(g.navn);
      allergiOversikt.set(normalisert, navnListe);
    }
  }
  const allergiRader = [...allergiOversikt.entries()].sort((a, b) => a[0].localeCompare(b[0], "nb"));

  const koordinat = await hentKoordinat(arrangement);
  const vaer = koordinat ? await hentVaermelding(koordinat, arrangement.tidspunkt) : null;

  const host = (await headers()).get("host");
  const protokoll = host?.startsWith("localhost") ? "http" : "https";
  const lenke = `${protokoll}://${host}/i/${kortkode}`;

  const sms = lagInvitasjonsSms({
    tittel: arrangement.tittel,
    stedNavn: forkortAdresse(arrangement.stedNavn),
    lenke,
    periode: { tidspunkt: arrangement.tidspunkt, sluttTidspunkt: arrangement.sluttTidspunkt },
  });

  const purrMottakerIds = harIkkeSvart.filter((g) => g.epost).map((g) => g.id);
  const sporsmalSvartPersonIder = new Set(alleSporsmalSvar.map((s) => s.personId));

  // Radens svar-status styrer navn og alle ikoner sin farge (positiv/advarsel/
  // negativ, samme mørk-i-lys/lys-i-mørk-par som selve radtinten) — "kjør
  // skikkelig tema" (bruker, 2026-09-01), i stedet for at bare bakgrunnen
  // fargelegges mens ikonene forble primærfarget.
  function statusFarge(status: (typeof svarStatus)[number] | undefined) {
    return status === "ja" ? "text-positiv" : status === "kanskje" ? "text-advarsel" : status === "nei" ? "text-negativ" : "text-primary";
  }

  function gjesteRad(gjest: (typeof godkjenteGjester)[number]) {
    const kjoring = kjoringPerPerson.get(gjest.id);
    const allergier = gjest.allergier.map(normaliserAllergi).filter(Boolean);
    const status = overordnetStatusPerPerson.get(gjest.id);
    const harSvartPaSporsmal = sporsmalSvartPersonIder.has(gjest.id);
    const gjestSporsmalSvar = sporsmal
      .map((sp) => {
        const svarRad = alleSporsmalSvar.find((s) => s.personId === gjest.id && s.sporsmalId === sp.id);
        return svarRad ? `${sp.tekst}: ${svarRad.svar ? "Ja" : "Nei"}` : null;
      })
      .filter((tekst): tekst is string => Boolean(tekst));
    // Hele raden tintes i status-fargen (bruker: "kunne ikke hele den boksen
    // være grønn?"). Den tidligere separate statusprikken er fjernet igjen —
    // den var aria-hidden (ga null skjermleser-verdi utover sr-only-labelen
    // rett under) og alltid nøyaktig samme farge som radens egen tint, så den
    // var ren visuell duplisering uten noen selvstendig a11y-gevinst. Se
    // claude.md-beslutning 2026-09-01.
    const radTintClass =
      status === "ja"
        ? "bg-positiv/10"
        : status === "kanskje"
          ? "bg-advarsel/10"
          : status === "nei"
            ? "bg-negativ/10"
            : "bg-background";
    const farge = statusFarge(status);
    const statusLabel = status ? STATUS_LABEL[status] : "Ikke svart";
    return (
      <li
        key={gjest.id}
        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl ${radTintClass} px-3 py-2`}
      >
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="sr-only">{statusLabel}</span>
          <p className={`min-w-0 max-w-36 truncate font-medium sm:max-w-64 ${farge}`} title={gjest.navn}>
            {gjest.navn}
          </p>
          <p className="hidden truncate text-sm text-foreground/60 sm:block">
            {gjest.epost ?? "Ingen e-post registrert ennå"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {allergier.length > 0 && (
            <HoverLabel tekst={`Allergi: ${allergier.join(", ")}`} align="end">
              <span className={farge}>
                <IconAllergi className="h-4 w-4" />
                <span className="sr-only">Allergi: {allergier.join(", ")}</span>
              </span>
            </HoverLabel>
          )}
          {arrangement.sporOmKjoring && kjoring?.kjoring === "trenger_skyss" && (
            <HoverLabel tekst="Trenger skyss" align="end">
              <span className={farge}>
                <IconHitchhike className="h-4 w-4" />
                <span className="sr-only">Trenger skyss</span>
              </span>
            </HoverLabel>
          )}
          {arrangement.sporOmKjoring &&
            (kjoring?.kjoring === "kjorer_med_plass" || kjoring?.kjoring === "kjorer_uten_plass") && (
              <HoverLabel
                tekst={
                  kjoring.kjoringPlasser
                    ? `Kjører, ${kjoring.kjoringPlasser} ledige plasser`
                    : "Kjører, ingen ledig plass"
                }
                align="end"
              >
                <span className={`flex items-center gap-1 ${farge}`}>
                  <IconCar className="h-4 w-4" />
                  {kjoring.kjoringPlasser ? (
                    <span className="text-xs font-medium">{kjoring.kjoringPlasser}</span>
                  ) : null}
                  <span className="sr-only">
                    Kjører
                    {kjoring.kjoringPlasser ? `, ${kjoring.kjoringPlasser} ledige plasser` : ", ingen ledig plass"}
                  </span>
                </span>
              </HoverLabel>
            )}
          {sporsmal.length > 0 && harSvartPaSporsmal && (
            <HoverLabel tekst={gjestSporsmalSvar.join(" · ")} align="end">
              <span className={farge}>
                <IconQuestion className="h-4 w-4" />
                <span className="sr-only">{gjestSporsmalSvar.join(". ")}</span>
              </span>
            </HoverLabel>
          )}
          <KopierLenkeKnapp
            lenke={`${protokoll}://${host}/i/${kortkode}?p=${lagPersonToken(gjest.id)}`}
            navn={gjest.navn}
            farge={farge}
          />
          {gjest.epost && (
            <ResendInvitasjonKnapp
              kortkode={kortkode}
              personId={gjest.id}
              harSvart={overordnetStatusPerPerson.has(gjest.id)}
              farge={farge}
            />
          )}
        </div>
      </li>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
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
          {arrangement.svarfrist && (
            <p className="flex items-center gap-1.5 text-xs text-foreground/50">
              <IconClock className="h-3.5 w-3.5" />
              Svar innen {formaterSvarfrist(arrangement.svarfrist)}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <ForhandsvisningModal kortkode={kortkode} arrangement={arrangement} deler={deler} koordinat={koordinat} vaer={vaer} />
          <RedigerModal
            arrangementId={arrangement.id}
            kortkode={kortkode}
            tittel={arrangement.tittel}
            tidspunkt={arrangement.tidspunkt}
            sluttTidspunkt={arrangement.sluttTidspunkt}
            stedNavn={arrangement.stedNavn}
            stedLat={arrangement.stedLat}
            stedLng={arrangement.stedLng}
            infotekst={arrangement.infotekst}
            allergener={arrangement.allergener}
            sporOmKjoring={arrangement.sporOmKjoring}
            svarfrist={arrangement.svarfrist}
            deler={deler}
            sporsmal={sporsmal}
            grupper={grupperForGodkjenning}
            valgteGruppeIder={inviterteGruppeIder.map((g) => g.gruppeId)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <section aria-labelledby="gjeste-heading" className={cardClass}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1">
                <h2 id="gjeste-heading" className="text-base font-semibold">
                  Gjesteliste ({godkjenteGjester.length})
                </h2>
                <InfoTooltip
                  label="Hvem er invitert"
                  tekst={
                    inviterteGruppeNavn.length === 0
                      ? "Hele organisasjonen er invitert."
                      : `Kun invitert: ${inviterteGruppeNavn.join(", ")}.`
                  }
                />
              </div>
              {purrMottakerIds.length > 0 && <PurrKnapp kortkode={kortkode} personIds={purrMottakerIds} />}
            </div>
            {godkjenteGjester.length === 0 ? (
              <p className="mt-3 text-sm text-foreground/50">Ingen gjester lagt til ennå.</p>
            ) : (
              <GjesteFilterListe
                grupper={[
                  {
                    id: "alle",
                    label: "Alle",
                    antall: godkjenteGjester.length,
                    innhold: <ul className="flex flex-col gap-2">{sorterteGodkjenteGjester.map(gjesteRad)}</ul>,
                  },
                  ...gjesteGrupper.map((gruppe) => ({
                    id: gruppe.status,
                    label: gruppe.tittel,
                    antall: gruppe.gjester.length,
                    farge: gruppe.farge,
                    innhold:
                      gruppe.gjester.length === 0 ? (
                        <p className="text-sm text-foreground/40">Her var det tomt...</p>
                      ) : (
                        <ul className="flex flex-col gap-2">{gruppe.gjester.map(gjesteRad)}</ul>
                      ),
                  })),
                  {
                    id: "ikke-svart",
                    label: "Ikke svart",
                    antall: harIkkeSvart.length,
                    farge: "noytral" as const,
                    innhold: (
                      <div className="flex flex-col gap-3">
                        {harIkkeSvart.length === 0 ? (
                          <p className="text-sm text-foreground/40">Her var det tomt...</p>
                        ) : (
                          <ul className="flex flex-col gap-2">{harIkkeSvart.map(gjesteRad)}</ul>
                        )}
                      </div>
                    ),
                  },
                ]}
              />
            )}
          </section>

          <section aria-labelledby="opptelling-heading" className={cardClass}>
            <h2 id="opptelling-heading" className="text-base font-semibold">
              Opptelling per programpost
            </h2>
            {deler.length === 0 ? (
              <p className="mt-3 text-sm text-foreground/50">Ingen programposter lagt til.</p>
            ) : (
              <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {deler.map((del) => {
                  const delSvar = alleSvar.filter((s) => s.delarrangementId === del.id);
                  const svarGrupper = svarStatus.map((status) => ({
                    status,
                    navn: delSvar
                      .filter((s) => s.status === status)
                      .map((s) => navnPerPersonId.get(s.personId))
                      .filter((n): n is string => Boolean(n)),
                  }));
                  const antallKommer = svarGrupper.find((g) => g.status === "ja")?.navn.length ?? 0;
                  const antallKanskje = svarGrupper.find((g) => g.status === "kanskje")?.navn.length ?? 0;
                  const antallNei = svarGrupper.find((g) => g.status === "nei")?.navn.length ?? 0;
                  return (
                    <li key={del.id} className="rounded-xl bg-background p-4">
                      <p className="font-medium">{del.navn}</p>
                      {del.matservering && (
                        <p className="mt-1 text-sm text-foreground/60">
                          Matservering{del.matType ? `: ${del.matType}` : ""}
                        </p>
                      )}
                      <p className="mt-3 text-2xl font-bold text-primary">{antallKommer} kommer</p>
                      <p className="mt-0.5 text-sm text-foreground/50">
                        {antallKanskje} kanskje · {antallNei} kan ikke
                      </p>
                      {delSvar.length > 0 && (
                        <details className="mt-3">
                          <summary className="cursor-pointer text-xs font-medium text-primary">Se navn</summary>
                          <div className="mt-2 flex flex-col gap-2">
                            {svarGrupper.map((gruppe) =>
                              gruppe.navn.length === 0 ? null : (
                                <div key={gruppe.status}>
                                  <p className="text-xs font-medium text-foreground/60">
                                    {STATUS_LABEL[gruppe.status]} ({gruppe.navn.length})
                                  </p>
                                  <ul className="mt-1 flex flex-wrap gap-1.5">
                                    {gruppe.navn.map((navn) => (
                                      <li
                                        key={navn}
                                        className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"
                                      >
                                        {navn}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              ),
                            )}
                          </div>
                        </details>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {allergiRader.length > 0 && (
            <section aria-labelledby="allergi-heading" className={cardClass}>
              <h2 id="allergi-heading" className="text-base font-semibold">
                Allergioversikt
              </h2>
              <ul className="mt-3 flex flex-col gap-1.5">
                {allergiRader.map(([allergi, navn]) => (
                  <li key={allergi} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="inline-flex shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                      {allergi}
                    </span>
                    <span className="text-sm text-foreground/70">{navn.join(", ")}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <section aria-labelledby="tekst-heading" className={cardClass}>
            <h2 id="tekst-heading" className="text-base font-semibold">
              Invitasjonstekst
            </h2>
            <div className="mt-4 flex flex-col gap-5">
              <KopierTekstboks
                label="SMS"
                tekst={sms}
                info={
                  <InfoKnapp tittel="Om SMS-lenken">
                    <p>
                      SMS-teksten inneholder en <span className="font-medium">felles lenke</span> — alle som får
                      SMS-en må selv skrive inn hvem de er når de svarer.
                    </p>
                    <p className="mt-2">
                      E-post sendes automatisk til alle inviterte med registrert e-post idet arrangementet
                      opprettes — bruk <span className="font-medium">Purr</span>-knappen i «Ikke svart»-fanen
                      i gjestelisten hvis du vil sende en påminnelse.
                    </p>
                  </InfoKnapp>
                }
              />
            </div>
          </section>

          {ventendeGjester.length > 0 && (
            <section aria-labelledby="kø-heading" className={cardClass}>
              <h2 id="kø-heading" className="text-base font-semibold">
                Godkjenningskø
              </h2>
              <ul className="mt-3 flex flex-col gap-3">
                {ventendeGjester.map((gjest) => (
                  <li key={gjest.id} className="flex flex-col gap-3 rounded-xl bg-background p-3">
                    <div>
                      <p className="font-medium">{gjest.navn}</p>
                      {gjest.epost && <p className="text-sm break-all text-foreground/60">{gjest.epost}</p>}
                    </div>
                    <form action={godkjennPerson.bind(null, kortkode, gjest.id)} className="flex flex-col gap-2">
                      {grupperForGodkjenning.length > 0 && (
                        <fieldset className="flex flex-wrap gap-1.5">
                          <legend className="mb-1 text-xs font-medium text-foreground/60">
                            Hvilken gruppe tilhører {gjest.navn}?
                          </legend>
                          {grupperForGodkjenningsko.map((g) => (
                            <label
                              key={g.id}
                              className="flex cursor-pointer items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-sm font-medium text-foreground/70 has-checked:bg-primary has-checked:text-primary-foreground hover:text-foreground"
                            >
                              <input type="radio" name="gruppeId" value={g.id} required className="sr-only" />
                              {g.navn}
                            </label>
                          ))}
                          <label className="flex cursor-pointer items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-sm font-medium text-foreground/70 has-checked:bg-primary has-checked:text-primary-foreground hover:text-foreground">
                            <input type="radio" name="gruppeId" value="ingen" required className="sr-only" />
                            Ingen gruppe (engangsgjest)
                          </label>
                        </fieldset>
                      )}
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          title={`Godkjenn ${gjest.navn}`}
                          className="flex-1 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80"
                        >
                          Godkjenn
                        </button>
                        <AvvisGjestKnapp kortkode={kortkode} personId={gjest.id} navn={gjest.navn} />
                      </div>
                    </form>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {arrangement.sporOmKjoring && (
            <section aria-labelledby="kjoring-heading" className={cardClass}>
              <h2 id="kjoring-heading" className="text-base font-semibold">
                Bilkjøring
              </h2>
              {sjafører.length === 0 && haikere.length === 0 ? (
                <p className="mt-3 text-sm text-foreground/50">Ingen har svart på kjøring ennå.</p>
              ) : (
                <>
                  <p className="mt-1 text-sm text-foreground/60">
                    {totaltLedigePlasser} ledige plasser · {haikere.length} trenger skyss
                  </p>
                  <ul className="mt-3 flex flex-col gap-2">
                    {sjafører.map(({ gjest, kjoring }) => (
                      <li
                        key={gjest.id}
                        className="flex items-center justify-between gap-3 rounded-xl bg-background p-3"
                      >
                        <p className="font-medium">{gjest.navn}</p>
                        <span className="flex items-center gap-1.5 text-primary">
                          <IconCar className="h-5 w-5" />
                          {kjoring.kjoringPlasser ? (
                            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium">
                              {kjoring.kjoringPlasser}
                            </span>
                          ) : (
                            <span className="text-xs font-medium text-foreground/40">Ingen plass</span>
                          )}
                        </span>
                      </li>
                    ))}
                    {haikere.map((gjest) => (
                      <li
                        key={gjest.id}
                        className="flex items-center justify-between gap-3 rounded-xl bg-background p-3"
                      >
                        <p className="font-medium">{gjest.navn}</p>
                        <IconHitchhike className="h-5 w-5 text-primary" />
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          )}

          {sporsmal.length > 0 &&
            sporsmal.map((sp) => {
              const spSvar = alleSporsmalSvar.filter((s) => s.sporsmalId === sp.id);
              const svartIds = new Set(spSvar.map((s) => s.personId));
              const jaNavn = spSvar
                .filter((s) => s.svar)
                .map((s) => navnPerPersonId.get(s.personId))
                .filter((n): n is string => Boolean(n));
              const neiNavn = spSvar
                .filter((s) => !s.svar)
                .map((s) => navnPerPersonId.get(s.personId))
                .filter((n): n is string => Boolean(n));
              const ikkeSvartNavn = godkjenteGjester.filter((g) => !svartIds.has(g.id)).map((g) => g.navn);
              const total = godkjenteGjester.length || 1;
              const jaPct = (jaNavn.length / total) * 100;
              const neiPct = (neiNavn.length / total) * 100;
              const ikkePct = (ikkeSvartNavn.length / total) * 100;
              return (
                <section key={sp.id} aria-labelledby={`sporsmal-${sp.id}-heading`} className={cardClass}>
                  <h2 id={`sporsmal-${sp.id}-heading`} className="text-base font-semibold">
                    {sp.tekst}
                  </h2>
                  <div
                    className="mt-3 flex h-2 overflow-hidden rounded-full bg-foreground/10"
                    role="img"
                    aria-label={`Ja ${jaNavn.length}, nei ${neiNavn.length}, ikke svart ${ikkeSvartNavn.length}`}
                  >
                    {jaPct > 0 && <span className="h-full bg-positiv/30" style={{ width: `${jaPct}%` }} />}
                    {neiPct > 0 && <span className="h-full bg-negativ/30" style={{ width: `${neiPct}%` }} />}
                    {ikkePct > 0 && <span className="h-full bg-foreground/10" style={{ width: `${ikkePct}%` }} />}
                  </div>
                  <p className="mt-1.5 text-xs text-foreground/60">
                    Ja {jaNavn.length} · Nei {neiNavn.length} · Ikke svart {ikkeSvartNavn.length}
                  </p>
                  {spSvar.length > 0 && (
                    <details className="mt-2">
                      <summary className="cursor-pointer text-xs font-medium text-primary">Vis detaljer</summary>
                      <div className="mt-2 flex flex-col gap-1.5 text-xs text-foreground/70">
                        {jaNavn.length > 0 && (
                          <p>
                            <span className="font-medium text-foreground">Ja:</span> {jaNavn.join(", ")}
                          </p>
                        )}
                        {neiNavn.length > 0 && (
                          <p>
                            <span className="font-medium text-foreground">Nei:</span> {neiNavn.join(", ")}
                          </p>
                        )}
                        {ikkeSvartNavn.length > 0 && (
                          <p>
                            <span className="font-medium text-foreground">Ikke svart:</span>{" "}
                            {ikkeSvartNavn.join(", ")}
                          </p>
                        )}
                      </div>
                    </details>
                  )}
                </section>
              );
            })}

          {kommentarer.length > 0 && (
            <section aria-labelledby="kommentar-heading" className={cardClass}>
              <h2 id="kommentar-heading" className="text-base font-semibold">
                Kommentarer
              </h2>
              <ul className="mt-3 flex flex-col gap-2">
                {kommentarer.map((k, i) => (
                  <li key={i} className="rounded-xl bg-background p-3 text-sm">
                    <span className="font-medium">{k.navn}:</span> {k.kommentar}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
