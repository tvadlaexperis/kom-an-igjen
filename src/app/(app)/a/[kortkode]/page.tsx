import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { arrangementer, arrangementSvar, delarrangementer, grupper, organisasjoner, personer, svar, svarStatus } from "@/db/schema";
import { IconCar, IconHitchhike } from "@/components/icons";
import { AvvisGjestKnapp } from "@/components/AvvisGjestKnapp";
import { GjesteFilterListe } from "@/components/GjesteFilterListe";
import { InfoKnapp } from "@/components/InfoKnapp";
import { KopierTekstboks } from "@/components/KopierTekstboks";
import { ResendInvitasjonKnapp } from "@/components/ResendInvitasjonKnapp";
import { PurrKnapp } from "@/components/PurrKnapp";
import { SendInvitasjonerKort } from "@/components/SendInvitasjonerKort";
import { VaerBadge } from "@/components/VaerBadge";
import { geokodeAdresse } from "@/lib/geokoding";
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

  const [deler, gjester, orgGrupper, invitertRoster, alleSvarRader, alleOverordnetSvarRader] = await Promise.all([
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

  const koordinat = await geokodeAdresse(arrangement.stedNavn);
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
    const allergier = gjest.allergier.filter((a) => a.trim());
    return (
      <li key={gjest.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-background px-3 py-2">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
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
      <p className="flex items-center gap-3 text-sm text-foreground/60">
        <span>{arrangement.stedNavn}</span>
        {vaer && <VaerBadge vaer={vaer} />}
      </p>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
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
                      E-post sender i stedet en <span className="font-medium">personlig lenke</span> per mottaker,
                      så de slipper det steget.
                    </p>
                  </InfoKnapp>
                }
              />
            </div>
            <SendInvitasjonerKort
              kortkode={kortkode}
              medlemmer={gjester
                .filter((g) => invitertIds.has(g.id))
                .map((g) => ({ id: g.id, navn: g.navn, epost: g.epost }))}
              purrMottakerIds={purrMottakerIds}
            />
          </section>

          <section aria-labelledby="gjeste-heading" className={cardClass}>
            <h2 id="gjeste-heading" className="text-base font-semibold">
              Gjesteliste ({godkjenteGjester.length})
            </h2>
            {godkjenteGjester.length === 0 ? (
              <p className="mt-3 text-sm text-foreground/50">Ingen gjester lagt til ennå.</p>
            ) : (
              <GjesteFilterListe
                grupper={[
                  {
                    id: "alle",
                    label: "Alle",
                    antall: godkjenteGjester.length,
                    innhold: <ul className="flex flex-col gap-2">{godkjenteGjester.map(gjesteRad)}</ul>,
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
                        {purrMottakerIds.length > 0 && <PurrKnapp kortkode={kortkode} personIds={purrMottakerIds} />}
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
                  return (
                    <li key={del.id} className="rounded-xl bg-background p-3">
                      <p className="font-medium">{del.navn}</p>
                      {del.matservering && (
                        <p className="mt-1 text-sm text-foreground/60">
                          Matservering{del.matType ? `: ${del.matType}` : ""}
                        </p>
                      )}
                      <div className="mt-2 flex flex-col gap-2">
                        {svarGrupper.map((gruppe) => (
                          <div key={gruppe.status}>
                            <p className="text-xs font-medium text-foreground/60">
                              {STATUS_LABEL[gruppe.status]} ({gruppe.navn.length})
                            </p>
                            {gruppe.navn.length > 0 && (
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
                            )}
                          </div>
                        ))}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <div className="flex flex-col gap-6">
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
