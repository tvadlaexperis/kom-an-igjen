"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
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
import { internalPasskey } from "@/db/schema";
import { nyId } from "@/lib/id";
import { erTillattEpost } from "@/lib/internalAllowlist";
import { hentInternalEpost, settInternalSesjon } from "@/lib/internalSesjon";
import { lesOgSlettUtfordring, settUtfordring } from "@/lib/internalPasskeyChallenge";

const REG_CHALLENGE_COOKIE = "internal_passkey_reg";
const LOGIN_CHALLENGE_COOKIE = "internal_passkey_login";

// rpID/origin utledes av request-hosten (samme mønster som magic-link-lenken i
// actions.ts) i stedet for en hardkodet env-verdi — fungerer da automatisk for
// både localhost i dev og faktisk domene i prod, uten egen konfigurasjon.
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

export type PasskeyEnhet = {
  id: string;
  enhetNavn: string | null;
  opprettet: Date;
  sistBrukt: Date | null;
};

export async function hentMinePasskeyer(): Promise<PasskeyEnhet[]> {
  const epost = await hentInternalEpost();
  if (!epost) return [];

  const rader = await db.select().from(internalPasskey).where(eq(internalPasskey.epost, epost));
  return rader
    .map((r) => ({ id: r.id, enhetNavn: r.enhetNavn, opprettet: r.opprettet, sistBrukt: r.sistBrukt }))
    .sort((a, b) => b.opprettet.getTime() - a.opprettet.getTime());
}

export async function startRegistrering(): Promise<
  PublicKeyCredentialCreationOptionsJSON | { feil: string }
> {
  const epost = await hentInternalEpost();
  if (!epost) return { feil: "Ikke innlogget." };

  const { rpID } = await hentRpInfo();
  const eksisterende = await db.select().from(internalPasskey).where(eq(internalPasskey.epost, epost));

  const options = await generateRegistrationOptions({
    rpName: "Koman Internal",
    rpID,
    userName: epost,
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
  const epost = await hentInternalEpost();
  if (!epost) return { feil: "Ikke innlogget." };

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

  await db.insert(internalPasskey).values({
    id: nyId(),
    epost,
    credentialId: credential.id,
    publicKey: Buffer.from(credential.publicKey).toString("base64url"),
    counter: credential.counter,
    enhetNavn: gjettEnhetNavn(userAgent),
  });

  revalidatePath("/internal");
  return { ok: true };
}

export async function startInnlogging(): Promise<PublicKeyCredentialRequestOptionsJSON> {
  const { rpID } = await hentRpInfo();

  // Tom allowCredentials — discoverable/resident-key-flyt, iOS viser sin egen
  // kontovelger uten at vi trenger å spørre om e-post på forhånd.
  const options = await generateAuthenticationOptions({
    rpID,
    userVerification: "preferred",
  });

  await settUtfordring(LOGIN_CHALLENGE_COOKIE, options.challenge);
  return options;
}

export async function fullforInnlogging(
  response: AuthenticationResponseJSON,
): Promise<{ ok: true } | { feil: string }> {
  const challenge = await lesOgSlettUtfordring<string>(LOGIN_CHALLENGE_COOKIE);
  if (!challenge) return { feil: "Utfordringen har utløpt. Prøv igjen." };

  const [rad] = await db.select().from(internalPasskey).where(eq(internalPasskey.credentialId, response.id));
  if (!rad) return { feil: "Ukjent enhet. Logg inn med e-post i stedet." };

  // Re-sjekkes ved HVER innlogging, ikke bare ved registrering — mister noen
  // tilgangen (slutter i no.experis.com, fjernes fra unntakslisten), skal en
  // liggende passkey ikke lenger fungere, jf. planen.
  if (!erTillattEpost(rad.epost)) return { feil: "Ikke tilgang." };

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
    .update(internalPasskey)
    .set({ counter: verifisering.authenticationInfo.newCounter, sistBrukt: new Date() })
    .where(eq(internalPasskey.id, rad.id));

  await settInternalSesjon(rad.epost);
  return { ok: true };
}

export async function fjernPasskey(id: string): Promise<{ ok: true } | { feil: string }> {
  const epost = await hentInternalEpost();
  if (!epost) return { feil: "Ikke innlogget." };

  const [rad] = await db.select().from(internalPasskey).where(eq(internalPasskey.id, id));
  if (!rad || rad.epost !== epost) return { feil: "Fant ikke enheten." };

  await db.delete(internalPasskey).where(eq(internalPasskey.id, id));
  revalidatePath("/internal");
  return { ok: true };
}
