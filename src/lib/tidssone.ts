import { fromDate, parseDateTime, toCalendarDateTime } from "@internationalized/date";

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

// DateTimeField/RsvpSkjema/opprett-/rediger-skjemaene sender klokkeslettløse, tidssone-
// naive strenger ("2026-09-15T17:30") — arrangørens tiltenkte KLOKKESLETT I OSLO, ikke i
// hvilken som helst tidssone. `new Date(raw)` på en slik streng tolkes av JS som RUNTIME-
// MILJØETS lokale tid: riktig i lokal dev (Mac-en står på Europe/Oslo), men Vercel kjører i
// UTC — der blir "17:30" lagret som 17:30 UTC, som formaterer til 19:30 i Oslo-tid. Denne
// funksjonen tolker strengen eksplisitt som Oslo klokkeslett (via @internationalized/date,
// som håndterer sommer-/vintertid korrekt) uansett hvilken tidssone kjøretidsmiljøet står i.
export function parseOsloDato(raw: string): Date | null {
  if (!raw) return null;
  try {
    return parseDateTime(raw).toDate(OSLO_TIDSSONE);
  } catch {
    return null;
  }
}

// Motsatt retning av parseOsloDato: et lagret (korrekt UTC-instant) Date konverteres til en
// tidssone-naiv Oslo-klokkeslett-streng for forhåndsutfylling av DateTimeField ved redigering.
// `Date.toISOString()` gir alltid UTC — å bruke den direkte (som RedigerForm.tsx gjorde) viser
// feil klokkeslett i redigeringsskjemaet så snart Oslo ikke er UTC (sommertid).
export function tilOsloIso(dato: Date): string {
  return toCalendarDateTime(fromDate(dato, OSLO_TIDSSONE)).toString();
}
