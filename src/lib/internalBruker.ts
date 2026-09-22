// Utleder et visningsnavn for Koman Internal-brukere direkte fra e-postens
// lokaldel — ingen egen brukertabell, INTERNAL_ALLOWLIST_EPOSTER er eneste
// kilde til "hvem finnes" (samme env var som src/lib/internalAllowlist.ts
// bruker til selve tilgangssjekken).
export function fornavnFraEpost(epost: string): string {
  const lokalDel = epost.split("@")[0] ?? epost;
  const fornavn = lokalDel.split(".")[0] ?? lokalDel;
  return fornavn.charAt(0).toUpperCase() + fornavn.slice(1).toLowerCase();
}

// "vegard.gunnarson@..." -> "Vegard Gunnarson". Brukt på profilsiden for et
// penere visningsnavn enn fornavnFraEpost alene.
export function visningsnavnFraEpost(epost: string): string {
  const lokalDel = epost.split("@")[0] ?? epost;
  return lokalDel
    .split(".")
    .filter(Boolean)
    .map((del) => del.charAt(0).toUpperCase() + del.slice(1).toLowerCase())
    .join(" ");
}

// "vegard.gunnarson@..." -> "VG", "torstein@..." -> "TO". Brukt til avatar-ikonet.
export function initialerFraEpost(epost: string): string {
  const lokalDel = epost.split("@")[0] ?? epost;
  const deler = lokalDel.split(".").filter(Boolean);
  if (deler.length >= 2) return (deler[0]!.charAt(0) + deler[1]!.charAt(0)).toUpperCase();
  return lokalDel.slice(0, 2).toUpperCase();
}

export function hentInternalBrukere(): { epost: string; fornavn: string }[] {
  return (process.env.INTERNAL_ALLOWLIST_EPOSTER ?? "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean)
    .map((epost) => ({ epost, fornavn: fornavnFraEpost(epost) }));
}
