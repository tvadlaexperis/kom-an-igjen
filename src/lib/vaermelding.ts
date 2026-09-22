import { loggHendelse } from "@/lib/helsesjekk";
import type { Koordinat } from "@/lib/geokoding";
import { osloMidnatt } from "@/lib/tidssone";

export type VaerIkon = "sol" | "sky" | "regn";
export type Vaermelding = { ikon: VaerIkon; maxGrader: number; minGrader: number };

function ikonFraKode(kode: number): VaerIkon {
  if (kode <= 1) return "sol";
  if (kode <= 48) return "sky";
  return "regn";
}

function tilDatoStreng(dato: Date): string {
  return osloMidnatt(dato).toISOString().slice(0, 10);
}

// Open-Meteo (gratis, ingen API-nøkkel) — samme mønster som geokodeAdresse:
// try/catch + null-fallback, siden en manglende værmelding aldri skal krasje
// invitasjons- eller arrangørsiden. Gratis forecast-endepunktet dekker kun
// ca. 16 dager frem i tid — arrangementer lenger frem returnerer stille null
// helt til de kommer innenfor rekkevidde.
export async function hentVaermelding(koordinat: Koordinat, dato: Date): Promise<Vaermelding | null> {
  try {
    const datoStreng = tilDatoStreng(dato);
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.searchParams.set("latitude", koordinat.lat.toString());
    url.searchParams.set("longitude", koordinat.lon.toString());
    url.searchParams.set("daily", "weathercode,temperature_2m_max,temperature_2m_min");
    url.searchParams.set("timezone", "Europe/Oslo");
    url.searchParams.set("start_date", datoStreng);
    url.searchParams.set("end_date", datoStreng);

    const res = await fetch(url, { next: { revalidate: 60 * 60 * 3 } });
    if (!res.ok) return null;

    // Open-Meteo svarer i sjeldne tilfeller 200 OK med et ikke-JSON driftsmelding-
    // eller rate-limit-svar. Sjekk content-type FØR parsing — unngår at res.json()
    // kaster en kryptisk "Unexpected token"-feil og gir i stedet en lesbar loggrad.
    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("json")) {
      await loggHendelse("vaermelding", `Uventet ikke-JSON-svar fra Open-Meteo (status ${res.status})`, {
        status: res.status,
        contentType,
      });
      return null;
    }

    const data = (await res.json()) as {
      daily?: { time: string[]; weathercode: number[]; temperature_2m_max: number[]; temperature_2m_min: number[] };
    };
    const indeks = data.daily?.time.indexOf(datoStreng) ?? -1;
    if (!data.daily || indeks === -1) return null;

    return {
      ikon: ikonFraKode(data.daily.weathercode[indeks]),
      maxGrader: Math.round(data.daily.temperature_2m_max[indeks]),
      minGrader: Math.round(data.daily.temperature_2m_min[indeks]),
    };
  } catch (err) {
    console.error("hentVaermelding feilet", err);
    await loggHendelse("vaermelding", err instanceof Error ? err.message : "Ukjent feil", {
      feil: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}
