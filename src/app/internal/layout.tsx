import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { forbedringsforslag, organisasjoner } from "@/db/schema";
import { InternalHeader } from "@/components/InternalHeader";
import { OrgLoggInnForm } from "@/components/OrgLoggInnForm";
import { STANDARD_ORG_SLUG } from "@/lib/orgKonstant";
import { harOrgSesjon } from "@/lib/orgSesjon";

export default async function InternalLayout({ children }: { children: React.ReactNode }) {
  const rader = await db
    .select()
    .from(organisasjoner)
    .where(eq(organisasjoner.slug, STANDARD_ORG_SLUG))
    .limit(1);
  const organisasjon = rader[0];

  const innlogget = organisasjon ? await harOrgSesjon(organisasjon.id) : false;

  if (!organisasjon || !innlogget) {
    return (
      <main
        id="main"
        className="mx-auto flex min-h-screen w-full max-w-md flex-1 flex-col justify-center gap-6 px-5 py-10"
      >
        <OrgLoggInnForm orgSlug={STANDARD_ORG_SLUG} orgNavn="eVent Internal" neste="/internal" />
      </main>
    );
  }

  const apneForslag = await db
    .select({ id: forbedringsforslag.id })
    .from(forbedringsforslag)
    .where(
      and(ne(forbedringsforslag.status, "ferdig"), ne(forbedringsforslag.status, "forkastet")),
    );

  return (
    <div className="flex min-h-screen flex-1 flex-col">
      <InternalHeader antallApneForslag={apneForslag.length} />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
        {children}
      </main>
    </div>
  );
}
