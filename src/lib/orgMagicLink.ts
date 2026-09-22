import { signaturStemmer, signer } from "@/lib/hmacHemmelighet";

// Org-ekvivalenten til internalMagicLink.ts. Payloaden bærer både personId og
// orgId (ikke bare en e-post) siden navngitt org-innlogging er scopet til én
// bestemt organisasjon — se validated-roaming-falcon.md Del 3. Samme 15 min
// levetid som /internal sin variant, av samme grunn (ligger i en innboks).
const LEVETID_MS = 15 * 60 * 1000;

type Payload = { personId: string; orgId: string; exp: number };

export function lagOrgMagicLinkToken(personId: string, orgId: string): string {
  const payload: Payload = { personId, orgId, exp: Date.now() + LEVETID_MS };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${payloadB64}.${signer(payloadB64)}`;
}

export function lesOrgMagicLinkToken(token: string): { personId: string; orgId: string } | null {
  const [payloadB64, gittSignatur] = token.split(".");
  if (!payloadB64 || !gittSignatur) return null;
  if (!signaturStemmer(gittSignatur, signer(payloadB64))) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString());
    if (typeof payload.personId !== "string" || typeof payload.orgId !== "string") return null;
    if (typeof payload.exp !== "number" || payload.exp < Date.now()) return null;
    return { personId: payload.personId, orgId: payload.orgId };
  } catch {
    return null;
  }
}
