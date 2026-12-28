import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { arrangementGrupper, arrangementUnntak, personGrupper, personer } from "@/db/schema";

// Hvem er invitert til et arrangement? Ingen rader i `arrangement_grupper` for
// arrangementet betyr ingen gruppeavgrensning er satt → hele organisasjonens
// roster er invitert (dagens/eksisterende oppførsel, bevisst bakoverkompatibelt).
// Personer arrangøren har krysset bort (`arrangement_unntak`) trekkes alltid fra.
export async function hentInvitertRoster(arrangementId: string, organisasjonId: string) {
  const [gruppeIder, unntak] = await Promise.all([
    db
      .select({ gruppeId: arrangementGrupper.gruppeId })
      .from(arrangementGrupper)
      .where(eq(arrangementGrupper.arrangementId, arrangementId)),
    db
      .select({ personId: arrangementUnntak.personId })
      .from(arrangementUnntak)
      .where(eq(arrangementUnntak.arrangementId, arrangementId)),
  ]);
  const fjernet = new Set((unntak ?? []).map((u) => u.personId));
  const utenFjernede = <T extends { id: string }>(rader: T[]) => rader.filter((p) => !fjernet.has(p.id));

  if (gruppeIder.length === 0) {
    return utenFjernede(await db.select().from(personer).where(eq(personer.organisasjonId, organisasjonId)));
  }

  return utenFjernede(
    await db
      .selectDistinct({
        id: personer.id,
        organisasjonId: personer.organisasjonId,
        navn: personer.navn,
        epost: personer.epost,
        telefon: personer.telefon,
        allergier: personer.allergier,
        verified: personer.verified,
        opprettet: personer.opprettet,
        sistOppdatert: personer.sistOppdatert,
      })
      .from(personer)
      .innerJoin(personGrupper, eq(personGrupper.personId, personer.id))
      .where(
        and(
          eq(personer.organisasjonId, organisasjonId),
          inArray(
            personGrupper.gruppeId,
            gruppeIder.map((g) => g.gruppeId),
          ),
        ),
      ),
  );
}
