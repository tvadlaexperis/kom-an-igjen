import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { arrangementGrupper, personGrupper, personer } from "@/db/schema";

// Hvem er invitert til et arrangement? Ingen rader i `arrangement_grupper` for
// arrangementet betyr ingen gruppeavgrensning er satt → hele organisasjonens
// roster er invitert (dagens/eksisterende oppførsel, bevisst bakoverkompatibelt).
export async function hentInvitertRoster(arrangementId: string, organisasjonId: string) {
  const gruppeIder = await db
    .select({ gruppeId: arrangementGrupper.gruppeId })
    .from(arrangementGrupper)
    .where(eq(arrangementGrupper.arrangementId, arrangementId));

  if (gruppeIder.length === 0) {
    return db.select().from(personer).where(eq(personer.organisasjonId, organisasjonId));
  }

  return db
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
    );
}
