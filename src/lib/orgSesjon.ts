import { cookies } from "next/headers";
import { signaturStemmer, signer } from "@/lib/hmacHemmelighet";

const COOKIE_NAVN = "org_sesjon";
const LEVETID_SEKUNDER = 60 * 60 * 24 * 30;

function lagToken(organisasjonId: string): string {
  const payload = JSON.stringify({
    orgId: organisasjonId,
    exp: Date.now() + LEVETID_SEKUNDER * 1000,
  });
  const payloadB64 = Buffer.from(payload).toString("base64url");
  return `${payloadB64}.${signer(payloadB64)}`;
}

function lesToken(token: string): { orgId: string; exp: number } | null {
  const [payloadB64, gittSignatur] = token.split(".");
  if (!payloadB64 || !gittSignatur) return null;

  if (!signaturStemmer(gittSignatur, signer(payloadB64))) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString());
    if (typeof payload.orgId !== "string" || typeof payload.exp !== "number") return null;
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function settOrgSesjon(organisasjonId: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAVN, lagToken(organisasjonId), {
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
