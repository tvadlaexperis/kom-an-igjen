// "Vegard Gunnarson" -> "VG", "Cher" -> "CH". Brukt til avatar-knappen for navngitt
// org-innlogging (personer.navn) — samme idé som internalBruker.ts sin
// initialerFraEpost, men her har vi et ekte navn å hente fra, ikke bare en e-post.
export function initialerFraNavn(navn: string): string {
  const deler = navn.trim().split(/\s+/).filter(Boolean);
  if (deler.length >= 2) {
    return (deler[0]!.charAt(0) + deler[deler.length - 1]!.charAt(0)).toUpperCase();
  }
  return (deler[0] ?? "").slice(0, 2).toUpperCase();
}
