import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { aktivitetsforslag, organisasjoner } from "@/db/schema";
import { harOrgSesjon } from "@/lib/orgSesjon";
import { OrgLoggInnForm } from "@/components/OrgLoggInnForm";
import { OpprettMedChat } from "@/components/OpprettMedChat";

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
      <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-5 pt-20 pb-10">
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

  return (
    <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-20 pb-16">
      <h1 className="text-xl font-semibold tracking-tight">Opprett arrangement</h1>
      <OpprettMedChat
        organisasjonId={organisasjon.id}
        orgSlug={orgSlug}
        seedTekst={seedTekst}
        forslagId={seedTekst ? forslagId : undefined}
      />
    </main>
  );
}
