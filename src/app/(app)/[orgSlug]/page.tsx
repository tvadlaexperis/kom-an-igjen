import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { aktivitetsforslag, arrangementer, organisasjoner, personer } from "@/db/schema";
import { harOrgSesjon } from "@/lib/orgSesjon";
import { OrgLoggInnForm } from "@/components/OrgLoggInnForm";
import { OrgHeader } from "@/components/OrgHeader";
import { OrgFooterLoggUt } from "@/components/OrgFooterLoggUt";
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
      <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-5 pt-6 pb-10">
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
    <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-16 md:max-w-5xl">
      <OrgHeader
        orgSlug={orgSlug}
        orgNavn={organisasjon.navn}
        antallMedlemmer={roster.length}
        antallInnkommende={ubrukteForslag.length}
      />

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

      <section aria-labelledby="medlemmer-heading" className="rounded-2xl bg-surface p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 id="medlemmer-heading" className="text-base font-semibold">
            Medlemmer
          </h2>
          {rosterUtenEpost.length > 0 && (
            <span
              className="flex h-6 min-w-6 items-center justify-center rounded-full bg-amber-500 px-1.5 text-xs font-semibold text-white"
              title={`${rosterUtenEpost.length} mangler e-post`}
            >
              {rosterUtenEpost.length}
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-foreground/60">
          {roster.length} {roster.length === 1 ? "person" : "personer"} i teamet
          {rosterUtenEpost.length > 0 && ` · ${rosterUtenEpost.length} mangler e-post`}
        </p>
        <Link
          href={`/${orgSlug}/medlemmer`}
          className="mt-3 inline-flex text-sm font-medium text-primary outline-none focus-visible:outline-2 focus-visible:outline-primary"
        >
          Se alle medlemmer →
        </Link>
      </section>

      <OrgFooterLoggUt loggUtAction={loggUtOrganisasjon.bind(null, orgSlug)} />
    </main>
  );
}
