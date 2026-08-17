"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { organisasjoner } from "@/db/schema";
import { verifiserPassord } from "@/lib/password";
import { settOrgSesjon, slettOrgSesjon } from "@/lib/orgSesjon";

export type LoggInnState = { error?: string };

export async function loggInnOrganisasjon(
  orgSlug: string,
  _prevState: LoggInnState,
  formData: FormData,
): Promise<LoggInnState> {
  const passord = String(formData.get("passord") ?? "");
  const neste = String(formData.get("neste") ?? `/${orgSlug}`);

  const rader = await db
    .select()
    .from(organisasjoner)
    .where(eq(organisasjoner.slug, orgSlug))
    .limit(1);
  const organisasjon = rader[0];

  if (!organisasjon || !(await verifiserPassord(passord, organisasjon.adminPassordHash))) {
    return { error: "Feil passord." };
  }

  await settOrgSesjon(organisasjon.id);
  // Bare tillat interne stier (unngå open redirect via protokoll-relative "//evil.com").
  redirect(neste.startsWith("/") && !neste.startsWith("//") ? neste : `/${orgSlug}`);
}

export async function loggUtOrganisasjon(orgSlug: string) {
  await slettOrgSesjon();
  redirect(`/${orgSlug}`);
}
