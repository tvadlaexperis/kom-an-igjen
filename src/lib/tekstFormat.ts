// Slår sammen to regler: ingen ALL CAPS, og stor forbokstav i hver setning.
// Løses i ett steg — å først small-caps'e alt og så kun kapitalisere setningsstart
// gir automatisk "KOM PÅ FEST!!!!!" -> "Kom på fest!!!!!" uten en egen ALL CAPS-sjekk.
export function tilSetningsformat(tekst: string): string {
  if (!tekst) return tekst;
  return tekst
    .toLowerCase()
    .replace(/(^|[.!?]+\s+|\n+\s*)([a-zæøåäöü])/gi, (_match, forrige: string, bokstav: string) => forrige + bokstav.toUpperCase());
}
