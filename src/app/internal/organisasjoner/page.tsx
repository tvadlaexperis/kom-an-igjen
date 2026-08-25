import { count } from "drizzle-orm";
import { db } from "@/db";
import { arrangementer, organisasjoner } from "@/db/schema";
import { MobilTilbakeTil } from "@/components/MobilTilbakeTil";
import { OSLO_TIDSSONE } from "@/lib/tidssone";

const datoFormat = new Intl.DateTimeFormat("nb-NO", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: OSLO_TIDSSONE,
});

export default async function OrganisasjonerSide() {
  const [orgRader, arrangementTelling] = await Promise.all([
    db.select().from(organisasjoner),
    db
      .select({ organisasjonId: arrangementer.organisasjonId, antall: count() })
      .from(arrangementer)
      .groupBy(arrangementer.organisasjonId),
  ]);
  const tellingPerOrg = new Map(arrangementTelling.map((t) => [t.organisasjonId, t.antall]));

  return (
    <div className="flex flex-col gap-4">
      <MobilTilbakeTil href="/internal" />
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Organisasjoner</h1>
        <p className="mt-1 text-sm text-foreground/60">
          Read-only oversikt. Ekte administrasjon (opprette/redigere/slette) er ikke bygget ennå.
        </p>
      </div>
      <ul className="flex flex-col gap-2">
        {orgRader.map((org) => (
          <li
            key={org.id}
            className="flex items-center justify-between gap-3 rounded-xl bg-surface p-3"
          >
            <div className="min-w-0">
              <p className="text-sm font-medium">{org.navn}</p>
              <p className="truncate text-xs text-foreground/50">
                /{org.slug} · opprettet {datoFormat.format(org.opprettet)}
              </p>
            </div>
            <span className="shrink-0 text-xs font-medium text-foreground/60">
              {tellingPerOrg.get(org.id) ?? 0} arrangementer
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
