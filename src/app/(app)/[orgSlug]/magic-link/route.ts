import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { organisasjoner, personer } from "@/db/schema";
import { lesOrgMagicLinkToken } from "@/lib/orgMagicLink";
import { harNavngittInnloggingsTilgang } from "@/lib/orgPersonTilgang";
import { settOrgSesjon } from "@/lib/orgSesjon";

type Props = { params: Promise<{ orgSlug: string }> };

// Egen Route Handler, ikke en side — cookies().set() (i settOrgSesjon) kan kun
// kalles fra en Server Action eller Route Handler. Speiler
// internal/magic-link/route.ts, men re-sjekker i tillegg at organisasjonen
// token-et ble utstedt for fortsatt er den samme som orgSlug peker på.
export async function GET(request: Request, { params }: Props) {
  const { orgSlug } = await params;
  const feilRedirect = NextResponse.redirect(new URL(`/${orgSlug}?feil=1`, request.url));

  const token = new URL(request.url).searchParams.get("token");
  const data = token ? lesOrgMagicLinkToken(token) : null;
  if (!data) return feilRedirect;

  const orgRader = await db.select().from(organisasjoner).where(eq(organisasjoner.slug, orgSlug)).limit(1);
  const organisasjon = orgRader[0];
  if (!organisasjon || organisasjon.id !== data.orgId) return feilRedirect;

  const personRader = await db.select().from(personer).where(eq(personer.id, data.personId)).limit(1);
  const person = personRader[0];
  if (!harNavngittInnloggingsTilgang(person, organisasjon.id)) return feilRedirect;

  await settOrgSesjon(organisasjon.id, data.personId);
  return NextResponse.redirect(new URL(`/${orgSlug}`, request.url));
}
