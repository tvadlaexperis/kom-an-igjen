import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { db } from "@/db";
import {
  arrangementer,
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
import { IconCar, IconHitchhike } from "@/components/icons";
import { AvvisGjestKnapp } from "@/components/AvvisGjestKnapp";
import { ForhandsvisningModal } from "@/components/ForhandsvisningModal";
import { GjesteFilterListe } from "@/components/GjesteFilterListe";
import { InfoKnapp } from "@/components/InfoKnapp";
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
import { hentVaermelding } from "@/lib/vaermelding";
import { OrgLoggInnForm } from "@/components/OrgLoggInnForm";
import { godkjennPerson } from "./actions";

const cardClass = "rounded-2xl bg-surface p-5";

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
    return <OrgLoggInnForm orgSlug={organisasjon.slug} orgNavn={organisasjon.navn} neste={`/a/${kortkode}`} />;
  }

  const [deler, gjester, orgGrupper, invitertRoster, alleSvarRader, alleOverordnetSvarRader, sporsmalRader, alleSporsmalSvarRader] =
    await Promise.all([
      db.select().from(delarrangementer).where(eq(delarrangementer.arrangementId, arrangement.id)),
      db.select().from(personer).where(eq(personer.organisasjonId, arrangement.organisasjonId)),
      db.select({ id: grupper.id, navn: grupper.navn }).from(grupper).where(eq(grupper.organisasjonId, arrangement.organisasjonId)),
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

  // Godkjenningskøen forblir org-bred (uverifiserte gjester er ikke koblet til noen
  // gruppe-invitasjon ennå), mens gjesteliste/opptelling avgrenses til den inviterte
  // gruppen (hele org hvis arrangementet ikke er gruppeavgrenset).
  const grupperForGodkjenning = [...orgGrupper].sort((a, b) => a.navn.localeCompare(b.navn, "nb"));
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
    { status: "ja" as const, tittel: "Kommer" },
    { status: "kanskje" as const, tittel: "Kommer kanskje" },
    { status: "nei" as const, tittel: "Kommer ikke" },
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
    stedNavn: arrangement.stedNavn,
    lenke,
    periode: { tidspunkt: arrangement.tidspunkt, sluttTidspunkt: arrangement.sluttTidspunkt },
  });

  const purrMottakerIds = harIkkeSvart.filter((g) => g.epost).map((g) => g.id);

  function gjesteRad(gjest: (typeof godkjenteGjester)[number]) {
    const kjoring = kjoringPerPerson.get(gjest.id);
    const allergier = gjest.allergier.map(normaliserAllergi).filter(Boolean);
    const status = overordnetStatusPerPerson.get(gjest.id);
    const dotClass = status === "ja" ? "bg-primary" : status === "nei" ? "bg-negativ" : "bg-foreground/30";
    const statusLabel = status ? STATUS_LABEL[status] : "Har ikke svart";
    return (
      <li key={gjest.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-background px-3 py-2">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
          <span aria-hidden="true" className={`h-2 w-2 shrink-0 self-center rounded-full ${dotClass}`} />
          <span className="sr-only">{statusLabel}</span>
          <p className="shrink-0 font-medium">{gjest.navn}</p>
          <p className="truncate text-sm text-foreground/60">{gjest.epost ?? "Ingen e-post registrert ennå"}</p>
          {allergier.map((a) => (
            <span
              key={a}
              className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"
            >
              {a}
            </span>
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {arrangement.sporOmKjoring && kjoring?.kjoring === "trenger_skyss" && (
            <span className="text-primary">
              <IconHitchhike className="h-4 w-4" />
              <span className="sr-only">Trenger skyss</span>
            </span>
          )}
          {arrangement.sporOmKjoring &&
            (kjoring?.kjoring === "kjorer_med_plass" || kjoring?.kjoring === "kjorer_uten_plass") && (
              <span className="flex items-center gap-1 text-primary">
                <IconCar className="h-4 w-4" />
                {kjoring.kjoringPlasser ? (
                  <span className="text-xs font-medium">{kjoring.kjoringPlasser}</span>
                ) : null}
                <span className="sr-only">
                  Kjører{kjoring.kjoringPlasser ? `, ${kjoring.kjoringPlasser} ledige plasser` : ", ingen ledig plass"}
                </span>
              </span>
            )}
          {gjest.epost && (
            <ResendInvitasjonKnapp
              kortkode={kortkode}
              personId={gjest.id}
              harSvart={overordnetStatusPerPerson.has(gjest.id)}
            />
          )}
        </div>
      </li>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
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
            deler={deler}
            sporsmal={sporsmal}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <section aria-labelledby="gjeste-heading" className={cardClass}>
            <div className="flex items-center justify-between gap-3">
              <h2 id="gjeste-heading" className="text-base font-semibold">
                Gjesteliste ({godkjenteGjester.length})
              </h2>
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
                    innhold:
                      gruppe.gjester.length === 0 ? (
                        <p className="text-sm text-foreground/40">Ingen ennå.</p>
                      ) : (
                        <ul className="flex flex-col gap-2">{gruppe.gjester.map(gjesteRad)}</ul>
                      ),
                  })),
                  {
                    id: "ikke-svart",
                    label: "Har ikke svart",
                    antall: harIkkeSvart.length,
                    innhold: (
                      <div className="flex flex-col gap-3">
                        {harIkkeSvart.length === 0 ? (
                          <p className="text-sm text-foreground/40">Ingen ennå.</p>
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
              <ul className="mt-3 flex flex-col gap-2">
                {allergiRader.map(([allergi, navn]) => (
                  <li key={allergi} className="rounded-xl bg-background p-3">
                    <span className="inline-flex rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                      {allergi}
                    </span>
                    <p className="mt-1.5 text-sm text-foreground/70">{navn.join(", ")}</p>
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
                      opprettes — bruk <span className="font-medium">Purr</span>-knappen i «Har ikke svart»-fanen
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
                          {grupperForGodkjenning.map((g) => (
                            <label
                              key={g.id}
                              className="flex cursor-pointer items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-sm font-medium text-foreground/70 has-checked:bg-primary has-checked:text-primary-foreground hover:text-foreground"
                            >
                              <input type="radio" name="gruppeId" value={g.id} required className="sr-only" />
                              {g.navn}
                            </label>
                          ))}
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

          {sporsmal.length > 0 && (
            <section aria-label="Spørsmål" className={cardClass}>
              <div className="flex flex-col gap-3">
                {sporsmal.map((sp) => {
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
                    <div key={sp.id} className="rounded-xl bg-background p-3">
                      <p className="text-sm font-medium">{sp.tekst}</p>
                      <div
                        className="mt-2 flex h-2 overflow-hidden rounded-full bg-foreground/10"
                        role="img"
                        aria-label={`Ja ${jaNavn.length}, nei ${neiNavn.length}, ikke svart ${ikkeSvartNavn.length}`}
                      >
                        {jaPct > 0 && <span className="h-full bg-primary" style={{ width: `${jaPct}%` }} />}
                        {neiPct > 0 && <span className="h-full bg-negativ" style={{ width: `${neiPct}%` }} />}
                        {ikkePct > 0 && <span className="h-full bg-foreground/25" style={{ width: `${ikkePct}%` }} />}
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
                    </div>
                  );
                })}
              </div>
            </section>
          )}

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
