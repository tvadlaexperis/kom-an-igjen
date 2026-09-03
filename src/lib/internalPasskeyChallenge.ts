import { cookies } from "next/headers";
import { signaturStemmer, signer } from "@/lib/hmacHemmelighet";

// Kortlevd, signert cookie for WebAuthn-challenges (registrering og innlogging).
// Appen har ingen server-side sesjonslagring utover cookies, så challengen må
// rundtures via klienten mellom start*()- og fullfor*()-server actions — samme
// HMAC-signeringsmønster som internal_sesjon-tokenet i internalSesjon.ts, bare
// med generisk payload og mye kortere levetid (én innloggings-ceremoni).
const LEVETID_SEKUNDER = 5 * 60;

function lagToken(payload: unknown): string {
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${payloadB64}.${signer(payloadB64)}`;
}

function lesToken<T>(token: string): T | null {
  const [payloadB64, gittSignatur] = token.split(".");
  if (!payloadB64 || !gittSignatur) return null;
  if (!signaturStemmer(gittSignatur, signer(payloadB64))) return null;

  try {
    return JSON.parse(Buffer.from(payloadB64, "base64url").toString()) as T;
  } catch {
    return null;
  }
}

export async function settUtfordring(cookieNavn: string, payload: unknown): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(cookieNavn, lagToken(payload), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: LEVETID_SEKUNDER,
  });
}

export async function lesOgSlettUtfordring<T>(cookieNavn: string): Promise<T | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(cookieNavn)?.value;
  cookieStore.delete(cookieNavn);
  if (!token) return null;
  return lesToken<T>(token);
}
