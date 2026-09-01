const EPOST_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type MasseinnleggelseRad = { navn: string; epost: string | null };

export function parseMasseinnleggelse(tekst: string): MasseinnleggelseRad[] {
  return tekst
    .split("\n")
    .map((linje) => linje.trim())
    .filter((linje) => linje !== "")
    .map(parseLinje);
}

function parseLinje(linje: string): MasseinnleggelseRad {
  const ord = linje.split(/\s+/);
  const sisteIndeks = ord.length - 1;
  const sisteOrd = ord[sisteIndeks].replace(/^[,;]+|[,;]+$/g, "");

  if (EPOST_REGEX.test(sisteOrd)) {
    const navn = ord
      .slice(0, sisteIndeks)
      .join(" ")
      .trim()
      .replace(/[,;]+$/g, "")
      .trim();
    return { navn: navn === "" ? sisteOrd : navn, epost: sisteOrd.toLowerCase() };
  }

  return { navn: linje, epost: null };
}

function normaliserForSammenligning(verdi: string): string {
  return verdi
    .toLowerCase()
    .replace(/æ/g, "ae")
    .replace(/ø/g, "o")
    .replace(/å/g, "a")
    .replace(/[^a-z0-9]/g, "");
}

// Advarsel, ikke blokkering — de aller fleste bedriftse-poster inneholder
// fornavnet i lokal-delen, så et avvik er verdt å flagge, men ikke stoppe på.
export function epostMatcherFornavn(navn: string, epost: string | null): boolean {
  if (!epost) return true;

  const fornavn = navn.trim().split(/\s+/)[0] ?? "";
  const fornavnNormalisert = normaliserForSammenligning(fornavn);
  if (fornavnNormalisert.length < 2) return true;

  const lokalDel = epost.split("@")[0] ?? "";
  return normaliserForSammenligning(lokalDel).includes(fornavnNormalisert);
}

const VANLIGE_DOMENESUFFIKSER = [".no", ".com"];

// Advarsel, ikke blokkering — fanger opp fumlefeil (manglende punktum,
// feilstavet endelse) uten å blokkere legitime .org/.io/.net-adresser.
// "no.experis.com" (appens eget domene) ender på ".com" og trigger ikke dette.
export function epostHarUvanligDomene(epost: string | null): boolean {
  if (!epost) return false;
  const e = epost.trim().toLowerCase();
  return !VANLIGE_DOMENESUFFIKSER.some((suffiks) => e.endsWith(suffiks));
}
