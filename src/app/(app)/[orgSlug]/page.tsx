import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { arrangementer, arrangementSvar, organisasjoner, personer } from "@/db/schema";
import { harOrgSesjon } from "@/lib/orgSesjon";
import { IconChevronDown } from "@/components/icons";
import { OrgLoggInnForm } from "@/components/OrgLoggInnForm";
import { OrgHeader } from "@/components/OrgHeader";
import { OrgFooterLoggUt } from "@/components/OrgFooterLoggUt";
import { loggUtOrganisasjon } from "./actions";

const dagFormat = new Intl.DateTimeFormat("nb-NO", { day: "numeric", month: "long" });
const tidFormat = new Intl.DateTimeFormat("nb-NO", { hour: "2-digit", minute: "2-digit" });

type Props = { params: Promise<{ orgSlug: string }> };

function dagerTil(mal: Date, na: Date): number {
  const enDag = 1000 * 60 * 60 * 24;
  const malMidnatt = new Date(mal.getFullYear(), mal.getMonth(), mal.getDate());
  const naMidnatt = new Date(na.getFullYear(), na.getMonth(), na.getDate());
  return Math.round((malMidnatt.getTime() - naMidnatt.getTime()) / enDag);
}

function statusEtikett(dager: number): string {
  if (dager === 0) return "I dag";
  if (dager === 1) return "I morgen";
  return `Om ${dager} dager`;
}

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

  const [alleArrangementer, roster, alleSvar] = await Promise.all([
    db
      .select()
      .from(arrangementer)
      .where(eq(arrangementer.organisasjonId, organisasjon.id)),
    db.select({ id: personer.id }).from(personer).where(eq(personer.organisasjonId, organisasjon.id)),
    db
      .select({ arrangementId: arrangementSvar.arrangementId, status: arrangementSvar.status })
      .from(arrangementSvar)
      .innerJoin(personer, eq(arrangementSvar.personId, personer.id))
      .where(and(eq(personer.organisasjonId, organisasjon.id), eq(personer.verified, true))),
  ]);

  const svarPerArrangement = new Map<string, { ja: number; kanskje: number }>();
  for (const s of alleSvar) {
    const tellinger = svarPerArrangement.get(s.arrangementId) ?? { ja: 0, kanskje: 0 };
    if (s.status === "ja") tellinger.ja += 1;
    else if (s.status === "kanskje") tellinger.kanskje += 1;
    svarPerArrangement.set(s.arrangementId, tellinger);
  }

  const na = new Date();
  const sortert = [...alleArrangementer].sort((a, b) => a.tidspunkt.getTime() - b.tidspunkt.getTime());
  const kommende = sortert.filter((a) => (a.sluttTidspunkt ?? a.tidspunkt).getTime() >= na.getTime());
  const tidligere = [...sortert]
    .filter((a) => (a.sluttTidspunkt ?? a.tidspunkt).getTime() < na.getTime())
    .reverse();

  function arrangementKort(a: (typeof sortert)[number]) {
    const tellinger = svarPerArrangement.get(a.id);
    return (
      <li key={a.id}>
        <Link
          href={`/a/${a.kortkode}`}
          className="block rounded-xl bg-background p-3 outline-none focus-visible:outline-2 focus-visible:outline-primary"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="font-medium">{a.tittel}</p>
            <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
              {statusEtikett(dagerTil(a.tidspunkt, na))}
            </span>
          </div>
          <p className="mt-1 text-sm text-foreground/60">
            {dagFormat.format(a.tidspunkt)} kl. {tidFormat.format(a.tidspunkt)} · {a.stedNavn}
          </p>
          {tellinger && (tellinger.ja > 0 || tellinger.kanskje > 0) && (
            <p className="mt-2 text-xs font-medium text-foreground/50">
              {tellinger.ja} kommer{tellinger.kanskje > 0 ? ` · ${tellinger.kanskje} kommer kanskje` : ""}
            </p>
          )}
        </Link>
      </li>
    );
  }

  function historikkKort(a: (typeof sortert)[number]) {
    const tellinger = svarPerArrangement.get(a.id);
    return (
      <li key={a.id}>
        <Link
          href={`/a/${a.kortkode}`}
          className="block rounded-xl bg-background p-3 outline-none focus-visible:outline-2 focus-visible:outline-primary"
        >
          <p className="font-medium text-foreground/70">{a.tittel}</p>
          <p className="mt-1 text-sm text-foreground/50">
            {dagFormat.format(a.tidspunkt)} · {a.stedNavn}
            {tellinger && tellinger.ja > 0 ? ` · ${tellinger.ja} kom` : ""}
          </p>
        </Link>
      </li>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-16 md:max-w-5xl" id="main">
      <OrgHeader orgSlug={orgSlug} orgNavn={organisasjon.navn} antallMedlemmer={roster.length} />

      <section aria-labelledby="arrangementer-heading" className="rounded-2xl bg-surface p-5">
        <h2 id="arrangementer-heading" className="text-base font-semibold">
          Arrangementer
        </h2>
        {kommende.length === 0 ? (
          <p className="mt-3 text-sm text-foreground/50">
            Ingen kommende arrangementer — opprett det første over.
          </p>
        ) : (
          <ul className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">{kommende.map(arrangementKort)}</ul>
        )}
      </section>

      {tidligere.length > 0 && (
        <details className="group rounded-2xl bg-surface p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between text-base font-semibold outline-none [&::-webkit-details-marker]:hidden">
            Historikk ({tidligere.length})
            <IconChevronDown className="h-4 w-4 text-foreground/50 transition-transform group-open:rotate-180" />
          </summary>
          <ul className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">{tidligere.map(historikkKort)}</ul>
        </details>
      )}

      <OrgFooterLoggUt loggUtAction={loggUtOrganisasjon.bind(null, orgSlug)} />
    </main>
  );
}
