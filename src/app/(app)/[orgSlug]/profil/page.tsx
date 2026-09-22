import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { loggUtOrganisasjon } from "@/app/(app)/[orgSlug]/actions";
import { fjernPasskey, fullforRegistrering, hentMinePasskeyer, startRegistrering } from "@/app/(app)/[orgSlug]/passkey/actions";
import { db } from "@/db";
import { organisasjoner, personer } from "@/db/schema";
import { IconLogOut } from "@/components/icons";
import { LeggTilPasskeyKnapp } from "@/components/LeggTilPasskeyKnapp";
import { MobilTilbakeTil } from "@/components/MobilTilbakeTil";
import { OrgLoggInn } from "@/components/OrgLoggInn";
import { initialerFraNavn } from "@/lib/navnInitialer";
import { harOrgSesjon, hentOrgPersonFraSesjon } from "@/lib/orgSesjon";

type Props = { params: Promise<{ orgSlug: string }> };

export default async function ProfilSide({ params }: Props) {
  const { orgSlug } = await params;

  const rader = await db.select().from(organisasjoner).where(eq(organisasjoner.slug, orgSlug)).limit(1);
  const organisasjon = rader[0];
  if (!organisasjon) notFound();

  const innlogget = await harOrgSesjon(organisasjon.id);
  if (!innlogget) {
    return (
      <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-5 pt-6 pb-10">
        <OrgLoggInn orgSlug={orgSlug} orgNavn={organisasjon.navn} neste={`/${orgSlug}/profil`} />
      </main>
    );
  }

  const orgPerson = await hentOrgPersonFraSesjon();
  // Filtrer på orgId i tillegg til at cookien finnes: en navngitt økt fra en
  // annen organisasjon skal ikke lese seg selv inn på denne org-ens profilside.
  const navngitt = orgPerson?.orgId === organisasjon.id ? orgPerson : null;

  // Passord-økt: ingen navngitt person å vise, og dermed ingen registrerings-UI
  // her ennå (biometri krever et navn å knytte credentialen til) — se
  // validated-roaming-falcon.md Del 5.
  if (!navngitt) {
    return (
      <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-16">
        <MobilTilbakeTil href={`/${orgSlug}`} />

        <div className="rounded-2xl bg-surface p-5">
          <h1 className="text-lg font-semibold tracking-tight">Ingen navngitt profil</h1>
          <p className="mt-2 text-sm text-foreground/60">
            Du er logget inn med adminpassordet, ikke som en navngitt person. Logg inn med navn
            for å bruke biometri på denne enheten.
          </p>
        </div>

        <form action={loggUtOrganisasjon.bind(null, orgSlug)}>
          <button
            type="submit"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-surface text-sm font-medium text-foreground/70 transition-colors hover:text-red-600 active:opacity-80 dark:hover:text-red-400"
          >
            <IconLogOut className="h-4 w-4" />
            Logg ut
          </button>
        </form>
      </main>
    );
  }

  const personRader = await db
    .select({ navn: personer.navn, epost: personer.epost, erAdmin: personer.erAdmin })
    .from(personer)
    .where(eq(personer.id, navngitt.personId))
    .limit(1);
  const person = personRader[0];
  if (!person) notFound();

  const minePasskeyer = await hentMinePasskeyer();

  return (
    <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-16">
      <MobilTilbakeTil href={`/${orgSlug}`} />

      <div className="flex items-center gap-4 rounded-2xl bg-surface p-5">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-foreground">
          {initialerFraNavn(person.navn)}
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold tracking-tight">{person.navn}</h1>
          <p className="truncate text-sm text-foreground/60">{person.epost ?? organisasjon.navn}</p>
          {person.erAdmin && (
            <span className="mt-1 inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
              Admin
            </span>
          )}
        </div>
      </div>

      <LeggTilPasskeyKnapp
        enheter={minePasskeyer}
        actions={{ startRegistrering, fullforRegistrering }}
        fjernPasskey={fjernPasskey}
      />

      <form action={loggUtOrganisasjon.bind(null, orgSlug)}>
        <button
          type="submit"
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-surface text-sm font-medium text-foreground/70 transition-colors hover:text-red-600 active:opacity-80 dark:hover:text-red-400"
        >
          <IconLogOut className="h-4 w-4" />
          Logg ut
        </button>
      </form>
    </main>
  );
}
