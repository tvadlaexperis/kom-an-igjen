import { signaturStemmer, signer } from "@/lib/hmacHemmelighet";

// Magic-link-token: kortlevd (15 min) siden det ligger i en e-postinnboks og i praksis
// fungerer som et passord-på-lenke. Selve sesjonen som opprettes når lenken klikkes
// (internalSesjon.ts) er langlevd — de to har bevisst ulik levetid.
const LEVETID_MS = 15 * 60 * 1000;

export function lagMagicLinkToken(epost: string): string {
  const payload = JSON.stringify({ epost, exp: Date.now() + LEVETID_MS });
  const payloadB64 = Buffer.from(payload).toString("base64url");
  return `${payloadB64}.${signer(payloadB64)}`;
}

export function lesMagicLinkToken(token: string): string | null {
  const [payloadB64, gittSignatur] = token.split(".");
  if (!payloadB64 || !gittSignatur) return null;
  if (!signaturStemmer(gittSignatur, signer(payloadB64))) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString());
    if (typeof payload.epost !== "string" || typeof payload.exp !== "number") return null;
    if (payload.exp < Date.now()) return null;
    return payload.epost;
  } catch {
    return null;
  }
}
