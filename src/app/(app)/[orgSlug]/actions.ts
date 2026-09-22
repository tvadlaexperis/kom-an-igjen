"use server";

import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { organisasjoner, personer } from "@/db/schema";
import { verifiserPassord } from "@/lib/password";
import { settOrgSesjon, slettOrgSesjon } from "@/lib/orgSesjon";
import { forOfte } from "@/lib/rateLimit";
import { sendEpost } from "@/lib/epost";
import { byggEpostHtml, escapeHtml } from "@/lib/epostMal";
import { lagOrgMagicLinkToken } from "@/lib/orgMagicLink";
import { harNavngittInnloggingsTilgang } from "@/lib/orgPersonTilgang";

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

export type OrgMagicLinkState = { melding?: string };

const ORG_NOYTRAL_MELDING = "Sjekk e-posten din for en innloggingslenke.";
const ORG_MAGIC_LINK_COOLDOWN_MS = 60 * 1000;

// Modul-scoped, ikke en DB-tabell — samme mønster/begrunnelse som
// bePomMagicLink i internal/actions.ts.
const sisteOrgMagicLinkForespoersel = new Map<string, number>();

// Org-ekvivalenten til bePomMagicLink. Nøytralt svar uansett om e-posten
// faktisk står på rosteret — rosteret er PII, se validated-roaming-falcon.md
// Del 3. orgSlug bindes inn fra kallstedet på samme måte som
// loggInnOrganisasjon over.
export async function bePomOrgMagicLink(
  orgSlug: string,
  _prevState: OrgMagicLinkState,
  formData: FormData,
): Promise<OrgMagicLinkState> {
  const epost = String(formData.get("epost") ?? "")
    .trim()
    .toLowerCase();
  if (!epost || !epost.includes("@")) return { melding: "Skriv inn en gyldig e-postadresse." };

  const noekkel = `${orgSlug}:${epost}`;
  const sisteTid = sisteOrgMagicLinkForespoersel.get(noekkel);
  if (sisteTid && Date.now() - sisteTid < ORG_MAGIC_LINK_COOLDOWN_MS) {
    return { melding: ORG_NOYTRAL_MELDING };
  }
  sisteOrgMagicLinkForespoersel.set(noekkel, Date.now());

  const orgRader = await db.select().from(organisasjoner).where(eq(organisasjoner.slug, orgSlug)).limit(1);
  const organisasjon = orgRader[0];

  if (organisasjon) {
    // Komposittunikt indeks (organisasjonId, epost) garanterer 0 eller 1 rad —
    // kryss-org-lekkasje er umulig by construction, se planen.
    const personRader = await db
      .select()
      .from(personer)
      .where(and(eq(personer.organisasjonId, organisasjon.id), eq(personer.epost, epost)))
      .limit(1);
    const person = personRader[0];

    if (person && harNavngittInnloggingsTilgang(person, organisasjon.id)) {
      const host = (await headers()).get("host");
      const protokoll = host?.startsWith("localhost") ? "http" : "https";
      const lenke = `${protokoll}://${host}/${orgSlug}/magic-link?token=${lagOrgMagicLinkToken(person.id, organisasjon.id)}`;

      await sendEpost({
        til: epost,
        emne: `Innloggingslenke til ${organisasjon.navn} på Kom´an`,
        tekst: `Klikk for å logge inn på ${organisasjon.navn}:\n\n${lenke}\n\nLenken er gyldig i 15 minutter. Ba du ikke om denne, kan du se bort fra e-posten.`,
        html: byggEpostHtml({
          forhandsvisning: `Logg inn på ${organisasjon.navn}`,
          innholdHtml: `<p style="margin:0 0 8px;font-size:17px;font-weight:600;">Logg inn på ${escapeHtml(organisasjon.navn)}</p>
            <p style="margin:0;">Klikk knappen under for å logge inn. Lenken er gyldig i 15 minutter — ba du ikke om denne, kan du se bort fra e-posten.</p>`,
          knapp: { tekst: "Logg inn", url: lenke },
        }),
      });
    }
  }

  return { melding: ORG_NOYTRAL_MELDING };
}
