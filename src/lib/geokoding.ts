import { loggHendelse } from "@/lib/helsesjekk";

export { forkortAdresse } from "@/lib/adresseFormat";

export type Koordinat = { lat: number; lon: number };
export type Adressetreff = { visningsnavn: string; lat: number; lon: number };

const NOMINATIM_USER_AGENT = "Koman-invitasjonsapp/1.0 (intern verktøy, Experis Bergen)";

// Foretrekker lagret koordinat (satt via StedAutocomplete når arrangøren velger et
// treff) fremfor å re-geokode adresseteksten på nytt ved hver sidevisning — raskere,
// unngår Nominatim sin rate-limit, og garanterer at teksten som vises faktisk
// samsvarer med pinnen på kartet.
export async function hentKoordinat(sted: {
  stedNavn: string;
  stedLat: number | null;
  stedLng: number | null;
}): Promise<Koordinat | null> {
  if (sted.stedLat !== null && sted.stedLng !== null) {
    return { lat: sted.stedLat, lon: sted.stedLng };
  }
  return geokodeAdresse(sted.stedNavn);
}

// Universell Google Maps-lenke — åpner appen på både iPhone og Android hvis
// installert, ellers webversjonen. Bruker koordinat når vi har den (matcher
// pinnen på kartet nøyaktig), faller ellers tilbake til fritekstsøk på stedsnavnet.
export function mapsLenke(stedNavn: string, koordinat: Koordinat | null): string {
  const query = koordinat ? `${koordinat.lat},${koordinat.lon}` : stedNavn;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export async function sokAdresser(query: string): Promise<Adressetreff[]> {
  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", query);
    url.searchParams.set("format", "json");
    url.searchParams.set("limit", "5");
    url.searchParams.set("accept-language", "no");

    const res = await fetch(url, {
      headers: { "User-Agent": NOMINATIM_USER_AGENT },
    });
    if (!res.ok) return [];

    const treff = (await res.json()) as Array<{ display_name: string; lat: string; lon: string }>;
    return treff.map((t) => ({
      visningsnavn: t.display_name,
      lat: Number.parseFloat(t.lat),
      lon: Number.parseFloat(t.lon),
    }));
  } catch (err) {
    console.error("sokAdresser feilet", err);
    return [];
  }
}

export async function geokodeAdresse(adresse: string): Promise<Koordinat | null> {
  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", adresse);
    url.searchParams.set("format", "json");
    url.searchParams.set("limit", "1");

    const res = await fetch(url, {
      headers: { "User-Agent": NOMINATIM_USER_AGENT },
      next: { revalidate: 60 * 60 * 24 },
    });
    if (!res.ok) return null;

    const treff = (await res.json()) as Array<{ lat: string; lon: string }>;
    const forste = treff[0];
    if (!forste) return null;

    return { lat: Number.parseFloat(forste.lat), lon: Number.parseFloat(forste.lon) };
  } catch (err) {
    console.error("geokodeAdresse feilet", err);
    await loggHendelse("geokoding", err instanceof Error ? err.message : "Ukjent feil", {
      adresse,
      feil: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}
