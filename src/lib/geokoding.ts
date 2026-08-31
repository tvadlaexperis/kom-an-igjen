export { forkortAdresse } from "@/lib/adresseFormat";

export type Koordinat = { lat: number; lon: number };
export type Adressetreff = { visningsnavn: string; lat: number; lon: number };

const NOMINATIM_USER_AGENT = "Koman-invitasjonsapp/1.0 (intern verktøy, Experis Bergen)";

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
