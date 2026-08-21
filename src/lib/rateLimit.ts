// Enkel, prosess-lokal rate-limiting (samme avveining som sisteForespoersel-
// Map-en i src/app/internal/actions.ts). Nullstilles ved cold start og deles
// ikke på tvers av flere Vercel-instanser, men gir reell friksjon mot
// scriptede masseforsøk (brute-force på passord, PII-scraping via loop over
// personId-er) — mye bedre enn ingen begrensning i det hele tatt.
const treff = new Map<string, { antall: number; vindusStart: number }>();

export function forOfte(noekkel: string, maksAntall: number, vinduMs: number): boolean {
  const naa = Date.now();
  const status = treff.get(noekkel);
  if (!status || naa - status.vindusStart > vinduMs) {
    treff.set(noekkel, { antall: 1, vindusStart: naa });
    return false;
  }
  status.antall++;
  return status.antall > maksAntall;
}
