import { createHmac, timingSafeEqual } from "node:crypto";

// Delt HMAC-signering for alle statelesse tokens i appen (org-sesjon, magic-link,
// person-lenke) — kaster i produksjon hvis SESSION_SECRET mangler, siden en stille
// dev-fallback ville latt hvem som helst som leser kildekoden forfalske gyldige tokens.
export function hemmelighet(): string {
  const fraEnv = process.env.SESSION_SECRET;
  if (fraEnv) return fraEnv;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET mangler i produksjon. Sett en ekte, tilfeldig verdi (f.eks. `openssl rand -base64 32`) " +
        "som miljøvariabel — uten den kan hvem som helst som leser kildekoden forfalske et gyldig token.",
    );
  }
  console.warn("SESSION_SECRET er ikke satt — bruker en usikker dev-fallback. Ikke bruk i produksjon.");
  return "dev-only-usikker-hemmelighet";
}

export function signer(payload: string): string {
  return createHmac("sha256", hemmelighet()).update(payload).digest("hex");
}

export function signaturStemmer(gittSignatur: string, forventetSignatur: string): boolean {
  const a = Buffer.from(gittSignatur);
  const b = Buffer.from(forventetSignatur);
  return a.length === b.length && timingSafeEqual(a, b);
}
