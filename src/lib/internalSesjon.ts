import { cookies } from "next/headers";
import { signaturStemmer, signer } from "@/lib/hmacHemmelighet";

const COOKIE_NAVN = "internal_sesjon";
// Langt lengre enn org-sesjonens 30 dager — magic-link-innlogging skal ikke trenge
// hyppig re-autentisering for de 3 utviklerne som har tilgang.
const LEVETID_SEKUNDER = 60 * 60 * 24 * 90;

function lagToken(epost: string): string {
  const payload = JSON.stringify({ epost, exp: Date.now() + LEVETID_SEKUNDER * 1000 });
  const payloadB64 = Buffer.from(payload).toString("base64url");
  return `${payloadB64}.${signer(payloadB64)}`;
}

// Eksportert (i motsetning til de andre funksjonene her) fordi den er ren og
// ikke bruker next/headers — src/middleware.ts kaller denne direkte på cookien
// fra NextRequest, siden middleware kjører FØR noen Server Component under
// /internal rekker å utføres. Uten dette kjører beskyttede sider likevel
// server-side (inkl. DB-spørringer) for uinnloggede requests, og resultatet
// havner i RSC-flight-payloaden i responsen — usynlig i rendret HTML, men
// lesbart rått i responsen (f.eks. via curl/view-source). Ren layout.tsx-gating
// (kun betinget rendring av {children}) er IKKE nok til å hindre dette.
export function lesInternalToken(token: string): { epost: string; exp: number } | null {
  const [payloadB64, gittSignatur] = token.split(".");
  if (!payloadB64 || !gittSignatur) return null;
  if (!signaturStemmer(gittSignatur, signer(payloadB64))) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString());
    if (typeof payload.epost !== "string" || typeof payload.exp !== "number") return null;
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function settInternalSesjon(epost: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAVN, lagToken(epost), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: LEVETID_SEKUNDER,
  });
}

export async function slettInternalSesjon(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAVN);
}

export async function harInternalSesjon(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAVN)?.value;
  if (!token) return false;
  return lesInternalToken(token) !== null;
}

// Brukes av passkey-registrering (src/app/internal/passkey/actions.ts) for å vite
// HVEM som registrerer en enhet — kun tilgjengelig for en allerede innlogget sesjon,
// jf. magic-link-flyten som allerede har bevist eposten.
export async function hentInternalEpost(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAVN)?.value;
  if (!token) return null;
  return lesInternalToken(token)?.epost ?? null;
}
