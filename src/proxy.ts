import { NextResponse, type NextRequest } from "next/server";
import { lesInternalToken } from "@/lib/internalSesjon";

// Metadata-rutene (favicon/apple-icon/OG-bilde) må være åpne — nettlesere,
// Teams/Slack-lenkeforhåndsvisninger o.l. henter disse uten sesjonscookie,
// og skal ikke bli sendt til innloggingssiden.
const APNE_STIER = new Set([
  "/internal/logg-inn",
  "/internal/magic-link",
  "/internal/icon",
  "/internal/apple-icon",
  "/internal/opengraph-image",
]);

// Uten dette kjører beskyttede /internal-sider (inkl. deres DB-spørringer)
// server-side selv for uinnloggede requests, og resultatet lekker ut i
// RSC-flight-payloaden — se lesInternalToken i internalSesjon.ts for detaljer.
// Proxy (tidligere "middleware") kjører før React rekker å rendre noe som
// helst under /internal, så dette er den eneste plassen som faktisk hindrer det.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (APNE_STIER.has(pathname)) return NextResponse.next();

  const token = request.cookies.get("internal_sesjon")?.value;
  const innlogget = token ? lesInternalToken(token) !== null : false;

  if (!innlogget) {
    return NextResponse.redirect(new URL("/internal/logg-inn", request.url));
  }

  return NextResponse.next();
}

// Proxy (i motsetning til gamle middleware.ts) kjører alltid på Node.js —
// derfor er lesInternalToken (node:crypto via hmacHemmelighet.ts) trygt her
// uten egen runtime-config (som faktisk ikke er tillatt i proxy-filer).
export const config = {
  matcher: ["/internal/:path*"],
};
