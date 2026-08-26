import { eq, inArray } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { grupper, organisasjoner, personer, personGrupper } from "@/db/schema";
import { harOrgSesjon } from "@/lib/orgSesjon";
import { OrgLoggInnForm } from "@/components/OrgLoggInnForm";
import { MedlemsListe } from "@/components/MedlemsListe";
import { MobilTilbakeTil } from "@/components/MobilTilbakeTil";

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

  const [roster, orgGrupper] = await Promise.all([
    db.select().from(personer).where(eq(personer.organisasjonId, organisasjon.id)),
    db.select().from(grupper).where(eq(grupper.organisasjonId, organisasjon.id)),
  ]);
  const sortert = [...roster].sort((a, b) => a.navn.localeCompare(b.navn, "nb"));

  const personIder = sortert.map((p) => p.id);
  const koblinger =
    personIder.length === 0
      ? []
      : await db
          .select({ personId: personGrupper.personId, gruppeId: personGrupper.gruppeId })
          .from(personGrupper)
          .where(inArray(personGrupper.personId, personIder));
  const gruppeIderPerPerson = new Map<string, string[]>();
  for (const k of koblinger) {
    gruppeIderPerPerson.set(k.personId, [...(gruppeIderPerPerson.get(k.personId) ?? []), k.gruppeId]);
  }
  const medlemmer = sortert.map((p) => ({ ...p, gruppeIder: gruppeIderPerPerson.get(p.id) ?? [] }));

  const grupperForVisning = [...orgGrupper]
    .sort((a, b) => a.navn.localeCompare(b.navn, "nb"))
    .map((g) => ({ id: g.id, navn: g.navn }));

  return (
    <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-16 md:max-w-5xl">
      <MobilTilbakeTil href={`/${orgSlug}`} />
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Medlemmer</h1>
        <p className="mt-1 text-sm text-foreground/60">
          {sortert.length} {sortert.length === 1 ? "medlem" : "medlemmer"}
        </p>
      </header>

      <MedlemsListe orgSlug={orgSlug} medlemmer={medlemmer} grupper={grupperForVisning} />
    </main>
  );
}
