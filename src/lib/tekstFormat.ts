// Slår sammen to regler: ingen ALL CAPS, og stor forbokstav i hver setning.
// Lowercaser KUN enkeltord som er skrevet med rene STORE BOKSTAVER (shouting),
// ord for ord — IKKE hele teksten under ett. Det bevarer vanlig Tittel-casing
// midt i en setning (f.eks. navn som "Torstein" i "Hilsen Torstein"), som en
// tidligere "lowercase alt, kapitaliser kun setningsstart"-variant ødela.
export function tilSetningsformat(tekst: string): string {
  if (!tekst) return tekst;
  const utenRop = tekst.replace(/[a-zA-ZæøåäöüÆØÅÄÖÜ]+/g, (ord) =>
    ord.length > 1 && ord === ord.toUpperCase() && ord !== ord.toLowerCase() ? ord.toLowerCase() : ord,
  );
  return utenRop.replace(/(^|[.!?]+\s+|\n+\s*)([a-zæøåäöü])/gi, (_match, forrige: string, bokstav: string) => forrige + bokstav.toUpperCase());
}
