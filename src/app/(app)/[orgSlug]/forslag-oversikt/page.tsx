import { asc, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { aktivitetsforslag, organisasjoner } from "@/db/schema";
import { harOrgSesjon } from "@/lib/orgSesjon";
import { hentOrgHeaderTall } from "@/lib/orgOversikt";
import { OrgLoggInnForm } from "@/components/OrgLoggInnForm";
import { OrgHeader } from "@/components/OrgHeader";
import { OrgFooterLoggUt } from "@/components/OrgFooterLoggUt";
import { SlettForslagKnapp } from "@/components/SlettForslagKnapp";
import { loggUtOrganisasjon } from "../actions";

const datoFormat = new Intl.DateTimeFormat("nb-NO", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

type Props = {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ sortering?: string }>;
};

export default async function ForslagOversiktSide({ params, searchParams }: Props) {
  const { orgSlug } = await params;
  const { sortering: sorteringRaw } = await searchParams;
  const sortering = sorteringRaw === "eldste" ? "eldste" : "nyeste";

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
        <OrgLoggInnForm
          orgSlug={orgSlug}
          orgNavn={organisasjon.navn}
          neste={`/${orgSlug}/forslag-oversikt`}
        />
      </main>
    );
  }

  const [forslag, { antallMedlemmer, antallInnkommende }] = await Promise.all([
    db
      .select()
      .from(aktivitetsforslag)
      .where(eq(aktivitetsforslag.organisasjonId, organisasjon.id))
      .orderBy(
        sortering === "eldste" ? asc(aktivitetsforslag.opprettet) : desc(aktivitetsforslag.opprettet),
      ),
    hentOrgHeaderTall(organisasjon.id),
  ]);

  return (
    <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-16 md:max-w-5xl">
      <OrgHeader
        orgSlug={orgSlug}
        orgNavn={organisasjon.navn}
        antallMedlemmer={antallMedlemmer}
        antallInnkommende={antallInnkommende}
      />

      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Aktivitetsforslag</h1>
          <p className="text-sm text-foreground/60">{forslag.length} forslag totalt</p>
        </div>
        <div className="flex gap-1 rounded-full bg-surface p-1">
          <Link
            href={`/${orgSlug}/forslag-oversikt?sortering=nyeste`}
            className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
              sortering === "nyeste" ? "bg-primary text-primary-foreground" : "text-foreground/70 hover:bg-primary-hover/15"
            }`}
          >
            Nyeste
          </Link>
          <Link
            href={`/${orgSlug}/forslag-oversikt?sortering=eldste`}
            className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
              sortering === "eldste" ? "bg-primary text-primary-foreground" : "text-foreground/70 hover:bg-primary-hover/15"
            }`}
          >
            Eldste
          </Link>
        </div>
      </header>

      {forslag.length === 0 ? (
        <div className="rounded-2xl bg-surface p-8 text-center">
          <p className="text-sm text-foreground/50">Ingen aktivitetsforslag ennå.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {forslag.map((f) => (
            <li key={f.id} className="flex flex-wrap items-center gap-4 rounded-2xl bg-surface p-5">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      f.brukt ? "bg-foreground/10 text-foreground/60" : "bg-primary/10 text-primary"
                    }`}
                  >
                    {f.brukt ? "Brukt" : "Nytt"}
                  </span>
                  <span className="text-xs text-foreground/50">{datoFormat.format(f.opprettet)}</span>
                </div>
                <p className="mt-2 text-sm text-foreground/90">{f.tekst}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Link
                  href={`/${orgSlug}/opprett?forslagId=${f.id}`}
                  className="rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/15"
                >
                  Lag eVent basert på dette forslaget →
                </Link>
                <SlettForslagKnapp orgSlug={orgSlug} forslagId={f.id} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <OrgFooterLoggUt loggUtAction={loggUtOrganisasjon.bind(null, orgSlug)} />
    </main>
  );
}
