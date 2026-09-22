import { eq } from "drizzle-orm";
import { db } from "@/db";
import { organisasjoner, orgPersonPasskey, personer } from "@/db/schema";
import { PersonAdminToggle } from "@/components/PersonAdminToggle";
import { OSLO_TIDSSONE } from "@/lib/tidssone";

const datoTidFormat = new Intl.DateTimeFormat("nb-NO", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: OSLO_TIDSSONE,
});

export default async function PersonerSide() {
  const [personRader, passkeyRader] = await Promise.all([
    db
      .select({
        id: personer.id,
        navn: personer.navn,
        epost: personer.epost,
        erAdmin: personer.erAdmin,
        orgNavn: organisasjoner.navn,
        orgSlug: organisasjoner.slug,
      })
      .from(personer)
      .innerJoin(organisasjoner, eq(personer.organisasjonId, organisasjoner.id))
      .orderBy(organisasjoner.navn, personer.navn),
    db.select({ personId: orgPersonPasskey.personId, sistBrukt: orgPersonPasskey.sistBrukt }).from(orgPersonPasskey),
  ]);

  const sisteInnloggingPerPerson = new Map<string, Date>();
  for (const rad of passkeyRader) {
    if (!rad.sistBrukt) continue;
    const gjeldende = sisteInnloggingPerPerson.get(rad.personId);
    if (!gjeldende || rad.sistBrukt > gjeldende) sisteInnloggingPerPerson.set(rad.personId, rad.sistBrukt);
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Personer</h1>
        <p className="mt-1 text-sm text-foreground/60">
          Alle personer på tvers av alle organisasjoner. Adminrettigheter håndheves ikke ennå noe
          sted i appen (kun lagret/vist) — bryteren under er derfor trygg å røre fritt, den gir
          ingen ny makt til noen før en tillatelsesmatrise kobles inn.
        </p>
        <p className="mt-2 text-sm text-foreground/60">
          &quot;Sist innlogget&quot; viser kun siste GODKJENTE biometri-pålogging (Face ID/Touch
          ID) på en registrert enhet — vanlige e-post-magic-link- og adminpassord-innlogginger
          logges ikke noe sted ennå, så en tom verdi betyr ikke nødvendigvis at personen aldri har
          logget inn.
        </p>
      </div>
      <ul className="flex flex-col gap-2">
        {personRader.map((p) => {
          const sisteInnlogging = sisteInnloggingPerPerson.get(p.id);
          return (
            <li key={p.id} className="flex items-center justify-between gap-3 rounded-xl bg-surface p-3">
              <div className="min-w-0">
                <p className="text-sm font-medium">{p.navn}</p>
                <p className="truncate text-xs text-foreground/50">
                  {p.epost ?? "Mangler e-post"} · {p.orgNavn} (/{p.orgSlug})
                </p>
                <p className="mt-0.5 text-xs text-foreground/40">
                  {sisteInnlogging
                    ? `Sist innlogget (biometri) ${datoTidFormat.format(sisteInnlogging)}`
                    : "Ingen registrert biometri-innlogging"}
                </p>
              </div>
              <div className="shrink-0">
                <PersonAdminToggle personId={p.id} erAdmin={p.erAdmin} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
