import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { aktivitetsforslag, arrangementer, organisasjoner, personer } from "@/db/schema";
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

  const [alleArrangementer, roster, ubrukteForslag] = await Promise.all([
    db
      .select()
      .from(arrangementer)
      .where(eq(arrangementer.organisasjonId, organisasjon.id)),
    db.select().from(personer).where(eq(personer.organisasjonId, organisasjon.id)),
    db
      .select({ id: aktivitetsforslag.id })
      .from(aktivitetsforslag)
      .where(
        and(
          eq(aktivitetsforslag.organisasjonId, organisasjon.id),
          eq(aktivitetsforslag.brukt, false),
        ),
      ),
  ]);

  const sortert = [...alleArrangementer].sort(
    (a, b) => a.tidspunkt.getTime() - b.tidspunkt.getTime(),
  );
  const rosterUtenEpost = roster.filter((p) => !p.epost);

  return (
    <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-20 pb-16 md:max-w-3xl">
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

      <div className="flex flex-col gap-3 md:flex-row">
        <Link
          href={`/${orgSlug}/opprett`}
          className="inline-flex h-12 w-full items-center justify-center rounded-full bg-primary px-6 font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80 md:flex-1"
        >
          Opprett arrangement
        </Link>

        <Link
          href={`/${orgSlug}/forslag-oversikt`}
          className="flex h-12 items-center justify-between gap-3 rounded-full bg-surface px-5 outline-none transition-colors focus-visible:outline-2 focus-visible:outline-primary hover:bg-primary-hover/10 md:flex-1"
        >
          <span className="text-sm font-medium">Innkommende aktivitetsforslag</span>
          {ubrukteForslag.length > 0 && (
            <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground">
              {ubrukteForslag.length}
            </span>
          )}
        </Link>

        <Link
          href={`/${orgSlug}/medlemmer`}
          className="flex h-12 items-center justify-between gap-3 rounded-full bg-surface px-5 outline-none transition-colors focus-visible:outline-2 focus-visible:outline-primary hover:bg-primary-hover/10 md:flex-1"
        >
          <span className="text-sm font-medium">Medlemmer</span>
          {rosterUtenEpost.length > 0 && (
            <span
              className="flex h-6 min-w-6 items-center justify-center rounded-full bg-amber-500 px-1.5 text-xs font-semibold text-white"
              title={`${rosterUtenEpost.length} mangler e-post`}
            >
              {rosterUtenEpost.length}
            </span>
          )}
        </Link>
      </div>

      <section aria-labelledby="arrangementer-heading" className="rounded-2xl bg-surface p-5">
        <h2 id="arrangementer-heading" className="text-base font-semibold">
          Arrangementer
        </h2>
        {sortert.length === 0 ? (
          <p className="mt-3 text-sm text-foreground/50">
            Ingen arrangementer ennå — opprett det første over.
          </p>
        ) : (
          <ul className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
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
