import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { organisasjoner, personer } from "@/db/schema";
import { harOrgSesjon } from "@/lib/orgSesjon";
import { OrgLoggInnForm } from "@/components/OrgLoggInnForm";
import { OrgFooterLoggUt } from "@/components/OrgFooterLoggUt";
import { MedlemsListe } from "@/components/MedlemsListe";
import { loggUtOrganisasjon } from "../actions";

type Props = { params: Promise<{ orgSlug: string }> };

export default async function MedlemmerSide({ params }: Props) {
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
        <OrgLoggInnForm orgSlug={orgSlug} orgNavn={organisasjon.navn} neste={`/${orgSlug}/medlemmer`} />
      </main>
    );
  }

  const roster = await db.select().from(personer).where(eq(personer.organisasjonId, organisasjon.id));
  const sortert = [...roster].sort((a, b) => a.navn.localeCompare(b.navn, "nb"));

  return (
    <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-16 md:max-w-5xl">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Medlemmer</h1>
        <p className="mt-1 text-sm text-foreground/60">
          {sortert.length} {sortert.length === 1 ? "medlem" : "medlemmer"} i teamet
        </p>
      </header>

      <MedlemsListe orgSlug={orgSlug} medlemmer={sortert} />

      <OrgFooterLoggUt loggUtAction={loggUtOrganisasjon.bind(null, orgSlug)} />
    </main>
  );
}
