import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { aktivitetsforslag, personer } from "@/db/schema";

// Delt av alle innloggede org-admin-sider (via OrgHeader) — antallene vises i
// header uansett hvilken underside man står på, så hver side trenger dem.
export async function hentOrgHeaderTall(organisasjonId: string) {
  const [roster, ubrukteForslag] = await Promise.all([
    db.select({ id: personer.id }).from(personer).where(eq(personer.organisasjonId, organisasjonId)),
    db
      .select({ id: aktivitetsforslag.id })
      .from(aktivitetsforslag)
      .where(and(eq(aktivitetsforslag.organisasjonId, organisasjonId), eq(aktivitetsforslag.brukt, false))),
  ]);

  return { antallMedlemmer: roster.length, antallInnkommende: ubrukteForslag.length };
}
