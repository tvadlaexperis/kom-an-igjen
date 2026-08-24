// Genererer en RFC 5545 (.ics)-fil for én kalenderhendelse. Brukt av
// /i/[kortkode]/kalender-route-handleren — iOS/Android/desktop-kalendere
// kjenner igjen text/calendar-MIME-typen og tilbyr "Legg til"-dialogen
// direkte, uten noen tredjeparts-SDK.

type IcsHendelse = {
  uid: string;
  tittel: string;
  start: Date;
  slutt: Date;
  sted?: string | null;
  beskrivelse?: string | null;
  url?: string | null;
};

function icsDato(dato: Date): string {
  return dato.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function icsTekst(verdi: string): string {
  return verdi
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

// RFC 5545 krever at linjer over 75 oktetter brytes med CRLF + ett innledende mellomrom.
function foldLinje(linje: string): string {
  if (linje.length <= 75) return linje;
  const deler: string[] = [];
  let rest = linje;
  while (rest.length > 75) {
    deler.push(rest.slice(0, 75));
    rest = " " + rest.slice(75);
  }
  deler.push(rest);
  return deler.join("\r\n");
}

export function genererIcs(hendelse: IcsHendelse): string {
  // URL-egenskapen leses ikke ut like konsekvent av alle kalenderapper (Google
  // Calendar viser den fint, enkelte mobil-apper gjemmer den) — lenken legges
  // derfor også inn i selve beskrivelsen for å garantere at den faktisk vises.
  const beskrivelseMedLenke = [hendelse.beskrivelse, hendelse.url ? `Se all info og svar: ${hendelse.url}` : null]
    .filter(Boolean)
    .join("\n\n");

  const linjer = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//eVent//NONSGML v1.0//NB",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${hendelse.uid}@event.app`,
    `DTSTAMP:${icsDato(new Date())}`,
    `DTSTART:${icsDato(hendelse.start)}`,
    `DTEND:${icsDato(hendelse.slutt)}`,
    `SUMMARY:${icsTekst(hendelse.tittel)}`,
    ...(hendelse.sted ? [`LOCATION:${icsTekst(hendelse.sted)}`] : []),
    ...(beskrivelseMedLenke ? [`DESCRIPTION:${icsTekst(beskrivelseMedLenke)}`] : []),
    ...(hendelse.url ? [`URL:${hendelse.url}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return linjer.map(foldLinje).join("\r\n") + "\r\n";
}

export function tilFilnavn(tekst: string): string {
  return tekst
    .toLowerCase()
    .replaceAll("æ", "ae")
    .replaceAll("ø", "o")
    .replaceAll("å", "a")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
