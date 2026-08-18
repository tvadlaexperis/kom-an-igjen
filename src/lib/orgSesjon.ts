import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAVN = "org_sesjon";
const LEVETID_SEKUNDER = 60 * 60 * 24 * 30;

function hemmelighet(): string {
  const fraEnv = process.env.SESSION_SECRET;
  if (fraEnv) return fraEnv;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET mangler i produksjon. Sett en ekte, tilfeldig verdi (f.eks. `openssl rand -base64 32`) " +
        "som miljøvariabel — uten den kan hvem som helst som leser kildekoden forfalske en gyldig admin-sesjon.",
    );
  }
  console.warn(
    "SESSION_SECRET er ikke satt — bruker en usikker dev-fallback. Ikke bruk i produksjon.",
  );
  return "dev-only-usikker-hemmelighet";
}

function signer(payload: string): string {
  return createHmac("sha256", hemmelighet()).update(payload).digest("hex");
}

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

  const forventetSignatur = signer(payloadB64);
  const a = Buffer.from(gittSignatur);
  const b = Buffer.from(forventetSignatur);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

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
