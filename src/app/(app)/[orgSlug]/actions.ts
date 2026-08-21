"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { organisasjoner } from "@/db/schema";
import { verifiserPassord } from "@/lib/password";
import { settOrgSesjon, slettOrgSesjon } from "@/lib/orgSesjon";
import { forOfte } from "@/lib/rateLimit";

export type LoggInnState = { error?: string };

// Delt org-passord uten annen brute-force-beskyttelse enn scrypt-forsinkelsen i
// verifiserPassord — begrenser antall forsøk per IP+org i tillegg.
const INNLOGGING_VINDU_MS = 5 * 60_000;
const INNLOGGING_MAKS = 8;

export async function loggInnOrganisasjon(
  orgSlug: string,
  _prevState: LoggInnState,
  formData: FormData,
): Promise<LoggInnState> {
  const passord = String(formData.get("passord") ?? "");
  const neste = String(formData.get("neste") ?? `/${orgSlug}`);

  const headerListe = await headers();
  const ip = headerListe.get("x-forwarded-for")?.split(",")[0]?.trim() || "ukjent";
  if (forOfte(`login:${orgSlug}:${ip}`, INNLOGGING_MAKS, INNLOGGING_VINDU_MS)) {
    return { error: "For mange forsøk — vent litt før du prøver igjen." };
  }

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
