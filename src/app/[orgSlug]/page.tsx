import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { arrangementer, organisasjoner, personer } from "@/db/schema";
import { harOrgSesjon } from "@/lib/orgSesjon";
import { OrgLoggInnForm } from "@/components/OrgLoggInnForm";
import { loggUtOrganisasjon } from "./actions";

const dagFormat = new Intl.DateTimeFormat("nb-NO", { day: "numeric", month: "long" });
const tidFormat = new Intl.DateTimeFormat("nb-NO", { hour: "2-digit", minute: "2-digit" });

type Props = { params: Promise<{ orgSlug: string }> };

export default async function OrganisasjonSide({ params }: Props) {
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
      <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-5 pt-20 pb-10">
        <OrgLoggInnForm orgSlug={orgSlug} orgNavn={organisasjon.navn} />
      </main>
    );
  }

  const [alleArrangementer, roster] = await Promise.all([
    db
      .select()
      .from(arrangementer)
      .where(eq(arrangementer.organisasjonId, organisasjon.id)),
    db.select().from(personer).where(eq(personer.organisasjonId, organisasjon.id)),
  ]);

  const sortert = [...alleArrangementer].sort(
    (a, b) => a.tidspunkt.getTime() - b.tidspunkt.getTime(),
  );

  return (
    <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-20 pb-16">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{organisasjon.navn}</h1>
          <p className="text-sm text-foreground/60">{roster.length} personer i teamet</p>
        </div>
        <form action={loggUtOrganisasjon.bind(null, orgSlug)}>
          <button type="submit" className="text-sm font-medium text-foreground/50 underline">
            Logg ut
          </button>
        </form>
      </header>

      <Link
        href={`/${orgSlug}/opprett`}
        className="inline-flex h-12 w-full items-center justify-center rounded-full bg-primary px-6 font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80"
      >
        Opprett arrangement
      </Link>

      <section aria-labelledby="arrangementer-heading" className="rounded-2xl bg-surface p-5">
        <h2 id="arrangementer-heading" className="text-base font-semibold">
          Arrangementer
        </h2>
        {sortert.length === 0 ? (
          <p className="mt-3 text-sm text-foreground/50">
            Ingen arrangementer ennå — opprett det første over.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {sortert.map((a) => (
              <li key={a.id}>
                <Link
                  href={`/a/${a.kortkode}`}
                  className="block rounded-xl bg-background p-3 outline-none focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <p className="font-medium">{a.tittel}</p>
                  <p className="text-sm text-foreground/60">
                    {dagFormat.format(a.tidspunkt)} kl. {tidFormat.format(a.tidspunkt)} ·{" "}
                    {a.stedNavn}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
