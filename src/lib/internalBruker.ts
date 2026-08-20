// Utleder et visningsnavn for eVent Internal-brukere direkte fra e-postens
// lokaldel — ingen egen brukertabell, INTERNAL_ALLOWLIST_EPOSTER er eneste
// kilde til "hvem finnes" (samme env var som src/lib/internalAllowlist.ts
// bruker til selve tilgangssjekken).
export function fornavnFraEpost(epost: string): string {
  const lokalDel = epost.split("@")[0] ?? epost;
  const fornavn = lokalDel.split(".")[0] ?? lokalDel;
  return fornavn.charAt(0).toUpperCase() + fornavn.slice(1).toLowerCase();
}

export function hentInternalBrukere(): { epost: string; fornavn: string }[] {
  return (process.env.INTERNAL_ALLOWLIST_EPOSTER ?? "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean)
    .map((epost) => ({ epost, fornavn: fornavnFraEpost(epost) }));
}
