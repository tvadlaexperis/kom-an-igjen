import { and, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { aktivitetsforslag, grupper, personer, personGrupper, organisasjoner } from "@/db/schema";
import { harOrgSesjon } from "@/lib/orgSesjon";
import { OrgLoggInnForm } from "@/components/OrgLoggInnForm";
import { OpprettMedChat } from "@/components/OpprettMedChat";
import { MobilTilbakeTil } from "@/components/MobilTilbakeTil";

type Props = {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ forslagId?: string }>;
};

export default async function OpprettSide({ params, searchParams }: Props) {
  const { orgSlug } = await params;
  const { forslagId } = await searchParams;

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
        <OrgLoggInnForm orgSlug={orgSlug} orgNavn={organisasjon.navn} neste={`/${orgSlug}/opprett`} />
      </main>
    );
  }

  let seedTekst: string | undefined;
  if (forslagId) {
    const forslagRader = await db
      .select({ tekst: aktivitetsforslag.tekst, organisasjonId: aktivitetsforslag.organisasjonId })
      .from(aktivitetsforslag)
      .where(eq(aktivitetsforslag.id, forslagId))
      .limit(1);
    const forslag = forslagRader[0];
    if (forslag && forslag.organisasjonId === organisasjon.id) {
      seedTekst = forslag.tekst;
    }
  }

  const nyligeForslag = await db
    .select({ id: aktivitetsforslag.id, tekst: aktivitetsforslag.tekst })
    .from(aktivitetsforslag)
    .where(and(eq(aktivitetsforslag.organisasjonId, organisasjon.id), eq(aktivitetsforslag.brukt, false)))
    .orderBy(desc(aktivitetsforslag.opprettet))
    .limit(3);

  const orgGrupper = await db
    .select({ id: grupper.id, navn: grupper.navn })
    .from(grupper)
    .where(eq(grupper.organisasjonId, organisasjon.id));
  const sorterteGrupper = [...orgGrupper].sort((a, b) => a.navn.localeCompare(b.navn, "nb"));

  // Med epost/gruppe per medlem kan skjemaet vise en advarsel FØR opprettelse hvis
  // noen av de faktisk inviterte mangler registrert e-post (i stedet for kun å
  // rapportere det i etterkant på invitasjonssiden). Venstre join siden et medlem
  // uten gruppe fortsatt skal telle med i "hele teamet"-scopet.
  const medlemGrupperRader = await db
    .select({ id: personer.id, navn: personer.navn, epost: personer.epost, gruppeId: personGrupper.gruppeId })
    .from(personer)
    .leftJoin(personGrupper, eq(personGrupper.personId, personer.id))
    .where(eq(personer.organisasjonId, organisasjon.id));
  const medlemmerMap = new Map<string, { id: string; navn: string; harEpost: boolean; gruppeIder: string[] }>();
  for (const rad of medlemGrupperRader) {
    const eksisterende = medlemmerMap.get(rad.id);
    if (eksisterende) {
      if (rad.gruppeId) eksisterende.gruppeIder.push(rad.gruppeId);
    } else {
      medlemmerMap.set(rad.id, {
        id: rad.id,
        navn: rad.navn,
        harEpost: !!rad.epost,
        gruppeIder: rad.gruppeId ? [rad.gruppeId] : [],
      });
    }
  }
  const medlemmer = [...medlemmerMap.values()];

  return (
    <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-16 md:max-w-5xl">
      <MobilTilbakeTil href={`/${orgSlug}`} />
      <h1 className="text-xl font-semibold tracking-tight">Opprett arrangement</h1>
      <OpprettMedChat
        organisasjonId={organisasjon.id}
        orgSlug={orgSlug}
        seedTekst={seedTekst}
        forslagId={seedTekst ? forslagId : undefined}
        grupper={sorterteGrupper}
        medlemmer={medlemmer}
        sidepanel={
          nyligeForslag.length > 0 ? (
            <section aria-labelledby="forslag-fra-teamet-heading" className="rounded-2xl bg-surface p-5">
              <h2 id="forslag-fra-teamet-heading" className="text-base font-semibold">
                Forslag fra teamet
              </h2>
              <ul className="mt-3 flex flex-col gap-2">
                {nyligeForslag.map((f) => (
                  <li key={f.id}>
                    <Link
                      href={`/${orgSlug}/opprett?forslagId=${f.id}`}
                      className="block rounded-xl bg-background p-3 text-sm text-foreground/90 outline-none transition-colors hover:bg-primary-hover/15 focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      <span className="line-clamp-2">{f.tekst}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                href={`/${orgSlug}/forslag-oversikt`}
                className="mt-3 inline-flex text-sm font-medium text-primary outline-none focus-visible:outline-2 focus-visible:outline-primary"
              >
                Se alle forslag →
              </Link>
            </section>
          ) : undefined
        }
      />
    </main>
  );
}
