import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { organisasjoner, personer } from "@/db/schema";
import { harOrgSesjon } from "@/lib/orgSesjon";
import { OrgLoggInnForm } from "@/components/OrgLoggInnForm";
import { MedlemsListe } from "@/components/MedlemsListe";
import { MobilTilbakeTil } from "@/components/MobilTilbakeTil";
import { IconPlus } from "@/components/icons";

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
      <MobilTilbakeTil href={`/${orgSlug}`} />
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Medlemmer</h1>
          <p className="mt-1 text-sm text-foreground/60">
            {sortert.length} {sortert.length === 1 ? "medlem" : "medlemmer"}
          </p>
        </div>
        <Link
          href={`/${orgSlug}/medlemmer/opprett`}
          title="Legg til medlem"
          className="glass-primary inline-flex h-11 items-center gap-1.5 rounded-full bg-primary px-3 text-sm font-medium text-primary-foreground outline-none transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-primary active:opacity-80 sm:px-4"
        >
          <IconPlus className="h-4 w-4 shrink-0" />
          <span className="sm:hidden">Legg til</span>
          <span className="hidden sm:inline">Legg til medlem</span>
        </Link>
      </header>

      <MedlemsListe orgSlug={orgSlug} medlemmer={sortert} />
    </main>
  );
}
