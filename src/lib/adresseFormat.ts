// Ren tekstfunksjon uten server-avhengigheter — kan trygt importeres fra "use client"-
// komponenter (i motsetning til @/lib/geokoding, som drar med seg db-tilkoblingen via
// helsesjekk.ts sin loggHendelse). Nominatim-treff kommer som en lang kommaseparert
// streng (stedsnavn, gate, bydel, by, postnr, land) — for lang til å vise fint på en
// mobil skjerm. Viser kun de tre første leddene; full presisjon beholdes uendret i
// href-lenker (mapsLenke) og i selve databaseverdien/redigeringsfeltet.
export function forkortAdresse(stedNavn: string): string {
  const deler = stedNavn
    .split(",")
    .map((d) => d.trim())
    .filter(Boolean);
  return deler.slice(0, 3).join(", ");
}
