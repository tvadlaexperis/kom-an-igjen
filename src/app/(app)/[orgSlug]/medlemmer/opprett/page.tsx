import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { organisasjoner } from "@/db/schema";
import { harOrgSesjon } from "@/lib/orgSesjon";
import { OrgLoggInnForm } from "@/components/OrgLoggInnForm";
import { LeggTilMedlemForm } from "@/components/MedlemsListe";
import { MobilTilbakeTil } from "@/components/MobilTilbakeTil";

type Props = { params: Promise<{ orgSlug: string }> };

export default async function LeggTilMedlemSide({ params }: Props) {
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
        <OrgLoggInnForm orgSlug={orgSlug} orgNavn={organisasjon.navn} neste={`/${orgSlug}/medlemmer/opprett`} />
      </main>
    );
  }

  return (
    <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-16">
      <MobilTilbakeTil href={`/${orgSlug}/medlemmer`} />
      <h1 className="text-xl font-semibold tracking-tight">Legg til medlem</h1>
      <section className="rounded-2xl bg-surface p-5">
        <LeggTilMedlemForm orgSlug={orgSlug} redirectTo={`/${orgSlug}/medlemmer`} />
      </section>
    </main>
  );
}
