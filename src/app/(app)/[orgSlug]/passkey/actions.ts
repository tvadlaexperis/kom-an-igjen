"use server";

import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { db } from "@/db";
import { organisasjoner, orgPersonPasskey, personer } from "@/db/schema";
import { nyId } from "@/lib/id";
import { lesOgSlettUtfordring, settUtfordring } from "@/lib/internalPasskeyChallenge";
import { harNavngittInnloggingsTilgang } from "@/lib/orgPersonTilgang";
import { hentOrgPersonFraSesjon, settOrgSesjon } from "@/lib/orgSesjon";
import type { PasskeyEnhet } from "@/lib/passkeyTyper";

// Org-ekvivalenten til internal/passkey/actions.ts — nøklet på personId, ikke
// e-post, se orgPersonPasskey i src/db/schema.ts og
// validated-roaming-falcon.md Del 2.
const REG_CHALLENGE_COOKIE = "org_passkey_reg";
const LOGIN_CHALLENGE_COOKIE = "org_passkey_login";

async function hentRpInfo(): Promise<{ rpID: string; origin: string }> {
  const host = (await headers()).get("host") ?? "localhost:3000";
  const rpID = host.split(":")[0];
  const protokoll = host.startsWith("localhost") ? "http" : "https";
  return { rpID, origin: `${protokoll}://${host}` };
}

function gjettEnhetNavn(userAgent: string | null): string {
  if (!userAgent) return "Ukjent enhet";
  if (/ipad/i.test(userAgent)) return "iPad";
  if (/iphone/i.test(userAgent)) return "iPhone";
  if (/macintosh/i.test(userAgent)) return "Mac";
  if (/android/i.test(userAgent)) return "Android";
  if (/windows/i.test(userAgent)) return "Windows";
  return "Ukjent enhet";
}

export async function hentMinePasskeyer(): Promise<PasskeyEnhet[]> {
  const orgPerson = await hentOrgPersonFraSesjon();
  if (!orgPerson) return [];

  const rader = await db.select().from(orgPersonPasskey).where(eq(orgPersonPasskey.personId, orgPerson.personId));
  return rader
    .map((r) => ({ id: r.id, enhetNavn: r.enhetNavn, opprettet: r.opprettet, sistBrukt: r.sistBrukt }))
    .sort((a, b) => b.opprettet.getTime() - a.opprettet.getTime());
}

// Returnerer {feil} når økten mangler personId (passord-innlogging) — den
// kodifiserte formen av "aldri passkey-registrering på passordbrukeren".
// Umulig å omgå klientside siden org_sesjon er HMAC-signert, se orgSesjon.ts.
export async function startRegistrering(): Promise<
  PublicKeyCredentialCreationOptionsJSON | { feil: string }
> {
  const orgPerson = await hentOrgPersonFraSesjon();
  if (!orgPerson) return { feil: "Logg inn med navn for å registrere biometri på denne enheten." };

  const personRader = await db.select().from(personer).where(eq(personer.id, orgPerson.personId)).limit(1);
  const person = personRader[0];
  if (!person || !harNavngittInnloggingsTilgang(person, orgPerson.orgId)) return { feil: "Ikke tilgang." };

  const orgRader = await db.select().from(organisasjoner).where(eq(organisasjoner.id, orgPerson.orgId)).limit(1);
  const organisasjon = orgRader[0];
  if (!organisasjon) return { feil: "Fant ikke organisasjonen." };

  const { rpID } = await hentRpInfo();
  const eksisterende = await db
    .select()
    .from(orgPersonPasskey)
    .where(eq(orgPersonPasskey.personId, orgPerson.personId));

  const options = await generateRegistrationOptions({
    rpName: organisasjon.navn,
    rpID,
    userName: person.epost ?? person.navn,
    attestationType: "none",
    excludeCredentials: eksisterende.map((p) => ({ id: p.credentialId })),
    authenticatorSelection: {
      residentKey: "required",
      userVerification: "preferred",
    },
  });

  await settUtfordring(REG_CHALLENGE_COOKIE, options.challenge);
  return options;
}

export async function fullforRegistrering(
  response: RegistrationResponseJSON,
): Promise<{ ok: true } | { feil: string }> {
  const orgPerson = await hentOrgPersonFraSesjon();
  if (!orgPerson) return { feil: "Ikke innlogget." };

  const challenge = await lesOgSlettUtfordring<string>(REG_CHALLENGE_COOKIE);
  if (!challenge) return { feil: "Utfordringen har utløpt. Prøv igjen." };

  const { rpID, origin } = await hentRpInfo();

  let verifisering;
  try {
    verifisering = await verifyRegistrationResponse({
      response,
      expectedChallenge: challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
    });
  } catch {
    return { feil: "Kunne ikke bekrefte enheten." };
  }
  if (!verifisering.verified || !verifisering.registrationInfo) {
    return { feil: "Kunne ikke bekrefte enheten." };
  }

  const { credential } = verifisering.registrationInfo;
  const userAgent = (await headers()).get("user-agent");

  await db.insert(orgPersonPasskey).values({
    id: nyId(),
    personId: orgPerson.personId,
    organisasjonId: orgPerson.orgId,
    credentialId: credential.id,
    publicKey: Buffer.from(credential.publicKey).toString("base64url"),
    counter: credential.counter,
    enhetNavn: gjettEnhetNavn(userAgent),
  });

  return { ok: true };
}

export async function startInnlogging(): Promise<PublicKeyCredentialRequestOptionsJSON> {
  const { rpID } = await hentRpInfo();

  // Tom allowCredentials — discoverable/resident-key-flyt, samme som /internal.
  const options = await generateAuthenticationOptions({
    rpID,
    userVerification: "preferred",
  });

  await settUtfordring(LOGIN_CHALLENGE_COOKIE, options.challenge);
  return options;
}

// orgSlug identifiserer hvilken organisasjons login-kort ceremonien ble startet
// fra — verifiseres mot credentialens lagrede organisasjonId før noen sesjon
// settes, slik at en enhet registrert for én organisasjon ikke kan brukes til
// å logge inn på en annens login-side selv om begge deler samme rpID/host.
export async function fullforInnlogging(
  orgSlug: string,
  response: AuthenticationResponseJSON,
): Promise<{ ok: true } | { feil: string }> {
  const challenge = await lesOgSlettUtfordring<string>(LOGIN_CHALLENGE_COOKIE);
  if (!challenge) return { feil: "Utfordringen har utløpt. Prøv igjen." };

  const [rad] = await db.select().from(orgPersonPasskey).where(eq(orgPersonPasskey.credentialId, response.id));
  if (!rad) return { feil: "Ukjent enhet. Logg inn med e-post i stedet." };

  const orgRader = await db.select().from(organisasjoner).where(eq(organisasjoner.slug, orgSlug)).limit(1);
  const organisasjon = orgRader[0];
  if (!organisasjon || organisasjon.id !== rad.organisasjonId) {
    return { feil: "Denne enheten er registrert for en annen organisasjon." };
  }

  const personRader = await db.select().from(personer).where(eq(personer.id, rad.personId)).limit(1);
  const person = personRader[0];
  // Re-sjekkes ved HVER innlogging, ikke bare ved registrering — mister noen
  // tilgangen (fjernes fra rosteret, mister e-post), skal en liggende passkey
  // ikke lenger fungere, jf. planen.
  if (!harNavngittInnloggingsTilgang(person, organisasjon.id)) return { feil: "Ikke tilgang." };

  const { rpID, origin } = await hentRpInfo();

  let verifisering;
  try {
    verifisering = await verifyAuthenticationResponse({
      response,
      expectedChallenge: challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      credential: {
        id: rad.credentialId,
        publicKey: new Uint8Array(Buffer.from(rad.publicKey, "base64url")),
        counter: rad.counter,
      },
    });
  } catch {
    return { feil: "Kunne ikke bekrefte innloggingen." };
  }
  if (!verifisering.verified) return { feil: "Kunne ikke bekrefte innloggingen." };

  await db
    .update(orgPersonPasskey)
    .set({ counter: verifisering.authenticationInfo.newCounter, sistBrukt: new Date() })
    .where(eq(orgPersonPasskey.id, rad.id));

  await settOrgSesjon(organisasjon.id, rad.personId);
  return { ok: true };
}

export async function fjernPasskey(id: string): Promise<{ ok: true } | { feil: string }> {
  const orgPerson = await hentOrgPersonFraSesjon();
  if (!orgPerson) return { feil: "Ikke innlogget." };

  const [rad] = await db.select().from(orgPersonPasskey).where(eq(orgPersonPasskey.id, id));
  if (!rad || rad.personId !== orgPerson.personId) return { feil: "Fant ikke enheten." };

  await db.delete(orgPersonPasskey).where(eq(orgPersonPasskey.id, id));
  return { ok: true };
}
