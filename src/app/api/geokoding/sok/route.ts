import { forOfte } from "@/lib/rateLimit";
import { sokAdresser } from "@/lib/geokoding";
import { hentOrgIdFraSesjon } from "@/lib/orgSesjon";

// Server-side proxy mot Nominatim for adresse-autocomplete i StedAutocomplete.tsx —
// nødvendig fordi Nominatim krever en egen User-Agent-header, som nettlesere nekter
// å sette fra klient-JS (forbidden header). Kun brukt fra opprett/rediger-skjemaene,
// som begge ligger bak org-sesjon — gater derfor selve API-ruten på samme sesjon i
// stedet for å la den stå åpen for hvem som helst (ville gjort serveren vår til en
// gratis, u-attribuert Nominatim-proxy for utenforstående). Rate-limitet per IP i
// tillegg, som ekstra bremsekloss mot en innlogget klient som spammer ved en feil.
export async function GET(request: Request) {
  if (!(await hentOrgIdFraSesjon())) {
    return Response.json({ treff: [] }, { status: 401 });
  }

  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 3) return Response.json({ treff: [] });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "ukjent";
  if (forOfte(`sted-sok:${ip}`, 20, 10_000)) {
    return Response.json({ treff: [] }, { status: 429 });
  }

  const treff = await sokAdresser(q);
  return Response.json({ treff });
}
