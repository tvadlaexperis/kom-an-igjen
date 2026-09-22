import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { personer } from "@/db/schema";
import { signaturStemmer, signer } from "@/lib/hmacHemmelighet";

const COOKIE_NAVN = "org_sesjon";
const LEVETID_SEKUNDER = 60 * 60 * 24 * 30;

type Payload = { orgId: string; personId?: string; exp: number };

function lagToken(organisasjonId: string, personId?: string): string {
  const payload: Payload = {
    orgId: organisasjonId,
    ...(personId ? { personId } : {}),
    exp: Date.now() + LEVETID_SEKUNDER * 1000,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${payloadB64}.${signer(payloadB64)}`;
}

function lesToken(token: string): Payload | null {
  const [payloadB64, gittSignatur] = token.split(".");
  if (!payloadB64 || !gittSignatur) return null;

  if (!signaturStemmer(gittSignatur, signer(payloadB64))) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString());
    if (typeof payload.orgId !== "string" || typeof payload.exp !== "number") return null;
    if (payload.personId !== undefined && typeof payload.personId !== "string") return null;
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

// `personId` er valgfri: passord-innlogging (eksisterende kallsteder) kaller
// uten den og produserer dermed aldri en navngitt økt. Siden payloaden er
// HMAC-signert kan klienten ikke forfalske en personId inn i en passord-økt —
// "aldri passkey-registrering på passordbrukeren" blir strukturelt umulig,
// ikke bare en if noen kan glemme. Se validated-roaming-falcon.md Del 1.
export async function settOrgSesjon(organisasjonId: string, personId?: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAVN, lagToken(organisasjonId, personId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: LEVETID_SEKUNDER,
  });
}

export async function slettOrgSesjon(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAVN);
}

export async function harOrgSesjon(organisasjonId: string): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAVN)?.value;
  if (!token) return false;
  const payload = lesToken(token);
  return payload?.orgId === organisasjonId;
}

// Brukes der vi trenger org-id-en til en innlogget admin uten å vite på forhånd
// hvilken org det gjelder (f.eks. support-chatboten, som er montert på tvers av
// alle org-sider). Returnerer null for anonyme besøkende — ikke en feilsituasjon.
export async function hentOrgIdFraSesjon(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAVN)?.value;
  if (!token) return null;
  return lesToken(token)?.orgId ?? null;
}

// Returnerer null for anonyme besøkende OG for passord-økter (ingen personId) —
// begge er "ingen navngitt person" sett fra kallerens ståsted. Brukes til å
// gate passkey-registrering/profilsiden på navngitt innlogging.
export async function hentOrgPersonFraSesjon(): Promise<{ orgId: string; personId: string } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAVN)?.value;
  if (!token) return null;
  const payload = lesToken(token);
  if (!payload?.personId) return null;
  return { orgId: payload.orgId, personId: payload.personId };
}

// Live DB-lesing, ikke fra cookien — en rolle bakt inn i en 30-dagers cookie
// ville forblitt gyldig i 30 dager etter at den ble fjernet i databasen.
// Ubrukt til faktisk gating denne runden (se validated-roaming-falcon.md Del 6).
export async function erOrgAdmin(organisasjonId: string): Promise<boolean> {
  const person = await hentOrgPersonFraSesjon();
  if (!person || person.orgId !== organisasjonId) return false;

  const rader = await db
    .select({ erAdmin: personer.erAdmin })
    .from(personer)
    .where(eq(personer.id, person.personId))
    .limit(1);
  return rader[0]?.erAdmin ?? false;
}

// Stub for runde 2 (tillatelsesmatrisen, se validated-roaming-falcon.md Del 6) —
// ingen handling kaller denne ennå. Når den kobles inn blir det én linje per
// handling (`await krevOrgAdmin(orgId)` tidlig i actionen) i stedet for en ny runde
// over alle mutasjonene.
export async function krevOrgAdmin(organisasjonId: string): Promise<boolean> {
  return erOrgAdmin(organisasjonId);
}
