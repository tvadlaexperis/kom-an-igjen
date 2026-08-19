import { loggHendelse } from "@/lib/helsesjekk";

export type Koordinat = { lat: number; lon: number };

export async function geokodeAdresse(adresse: string): Promise<Koordinat | null> {
  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", adresse);
    url.searchParams.set("format", "json");
    url.searchParams.set("limit", "1");

    const res = await fetch(url, {
      headers: { "User-Agent": "eVent-invitasjonsapp/1.0 (intern verktøy, Experis Bergen)" },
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
