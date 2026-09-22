import "server-only";
import { loggHendelse } from "@/lib/helsesjekk";
import type { Koordinat } from "@/lib/geokoding";

const NOMINATIM_USER_AGENT = "Koman-invitasjonsapp/1.0 (intern verktøy, Experis Bergen)";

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
