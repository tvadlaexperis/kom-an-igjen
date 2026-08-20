import { signaturStemmer, signer } from "@/lib/hmacHemmelighet";

// Personlig, tidsubegrenset gjeste-lenke (?p=... på /i/[kortkode]) — gir ikke mer tilgang
// enn dagens "velg navn fra listen"-flyt allerede gir (kun til egne RSVP-data), så et
// utløp gir ingen ekstra sikkerhet. Roteres kun ved å bytte SESSION_SECRET, som org-sesjon.
export function lagPersonToken(personId: string): string {
  const payloadB64 = Buffer.from(personId).toString("base64url");
  return `${payloadB64}.${signer(payloadB64)}`;
}

export function lesPersonToken(token: string): string | null {
  const [payloadB64, gittSignatur] = token.split(".");
  if (!payloadB64 || !gittSignatur) return null;
  if (!signaturStemmer(gittSignatur, signer(payloadB64))) return null;

  try {
    return Buffer.from(payloadB64, "base64url").toString();
  } catch {
    return null;
  }
}
