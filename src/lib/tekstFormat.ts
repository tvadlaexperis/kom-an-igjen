// Slår sammen to regler: ingen ALL CAPS, og stor forbokstav i hver setning.
// Løses i ett steg — å først small-caps'e alt og så kun kapitalisere setningsstart
// gir automatisk "KOM PÅ FEST!!!!!" -> "Kom på fest!!!!!" uten en egen ALL CAPS-sjekk.
export function tilSetningsformat(tekst: string): string {
  if (!tekst) return tekst;
  return tekst
    .toLowerCase()
    .replace(/(^|[.!?]+\s+|\n+\s*)([a-zæøåäöü])/gi, (_match, forrige: string, bokstav: string) => forrige + bokstav.toUpperCase());
}

// Samme regel som over, men per kommaseparert element — for lister som allergivarsler
// ("skalldyr, peanøtter" -> "Skalldyr, Peanøtter") der hvert element leses som sin egen
// "setning", ikke bare første ord i hele strengen.
export function tilSetningsformatListe(kommaListe: string): string {
  if (!kommaListe) return kommaListe;
  return kommaListe
    .split(",")
    .map((del) => tilSetningsformat(del.trim()))
    .filter(Boolean)
    .join(", ");
}
