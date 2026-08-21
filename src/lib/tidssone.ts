// Appen har ingen brukere utenfor Norge (jf. "ingen i18n i v1"-scope), men Server
// Components rendres på Vercel, som kjører i UTC uansett hvor brukeren er — uten en
// eksplisitt timeZone formaterer Intl.DateTimeFormat da klokkeslett i UTC, ikke norsk
// tid. "Europe/Oslo" (i stedet for en hardkodet UTC+1-offset) håndterer sommertid/vintertid
// automatisk via IANA-tidssonedatabasen.
export const OSLO_TIDSSONE = "Europe/Oslo";

const osloDatoNokkelFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: OSLO_TIDSSONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// Kalenderdagen (midnatt UTC-representert) et tidspunkt faller på i norsk tid — brukes til
// "samme dag"-sammenligninger og dag-diff-utregninger, som ellers ville brukt kjøretidsmiljøets
// lokale tidssone (UTC på Vercel) og gitt feil svar nær midnatt norsk tid.
export function osloMidnatt(dato: Date): Date {
  return new Date(`${osloDatoNokkelFormat.format(dato)}T00:00:00Z`);
}
