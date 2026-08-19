import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { organisasjoner } from "@/db/schema";
import { AktivitetsForslagForm } from "@/components/AktivitetsForslagForm";

type Props = { params: Promise<{ orgSlug: string }> };

export default async function ForslagSide({ params }: Props) {
  const { orgSlug } = await params;

  const rader = await db
    .select({ navn: organisasjoner.navn })
    .from(organisasjoner)
    .where(eq(organisasjoner.slug, orgSlug))
    .limit(1);
  const organisasjon = rader[0];
  if (!organisasjon) notFound();

  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-5 pt-20 pb-16"
    >
      <header className="flex flex-col gap-2 text-center">
        <h1 className="text-xl font-semibold tracking-tight">Aktivitetsforslag</h1>
        <p className="text-sm text-foreground/60">
          Har du en idé til noe {organisasjon.navn} bør finne på sammen? Send det inn her.
        </p>
      </header>

      <AktivitetsForslagForm orgSlug={orgSlug} />
    </main>
  );
}
