import { HoverLabel } from "@/components/HoverLabel";
import { hentChatbotStatus, sjekkDatabaseLive, type TjenesteStatus } from "@/lib/helsesjekk";

const CF_MODEL = process.env.CF_MODEL || "@cf/meta/llama-3.1-8b-instruct";

type Tjeneste = {
  navn: string;
  kategori: string;
  beskrivelse: string;
  envVars?: string[];
  status?: TjenesteStatus;
};

function statusUtseende(status?: TjenesteStatus) {
  if (!status) return { prikk: "bg-foreground/25", tekst: "Ikke overvåket" };
  if (status.oppe) return { prikk: "bg-emerald-500", tekst: "Oppe" };
  if (status.ukjent) return { prikk: "bg-amber-500", tekst: "Ukjent" };
  return { prikk: "bg-red-500", tekst: "Nede" };
}

function EnvBadge({ navn }: { navn: string }) {
  const satt = Boolean(process.env[navn]);
  return (
    <HoverLabel tekst={satt ? `${navn} er satt` : `${navn} mangler i miljøet`}>
      <span
        className={`rounded-full px-2 py-0.5 font-mono text-xs ${
          satt ? "bg-primary/10 text-primary" : "bg-red-500/10 text-red-600 dark:text-red-400"
        }`}
      >
        {navn}
      </span>
    </HoverLabel>
  );
}

export default async function StackSide() {
  const [dbStatus, chatbotStatus] = await Promise.all([sjekkDatabaseLive(), hentChatbotStatus()]);

  const tjenester: Tjeneste[] = [
    {
      navn: "Next.js på Vercel",
      kategori: "Hosting & rammeverk",
      beskrivelse: "App Router + Turbopack, TypeScript, Tailwind CSS v4. Deployes til Vercel.",
    },
    {
      navn: "Turso (libSQL)",
      kategori: "Database",
      beskrivelse:
        "SQLite-kompatibel database via Drizzle ORM. Faller tilbake til en lokal SQLite-fil (local.db) hvis TURSO_DATABASE_URL mangler.",
      envVars: ["TURSO_DATABASE_URL", "TURSO_AUTH_TOKEN"],
      status: dbStatus,
    },
    {
      navn: "Cloudflare Workers AI",
      kategori: "Chatbot",
      beskrivelse: `Driver "opprett arrangement"-chatboten (JSON-mode, ikke ekte tool-calling). Modell: ${CF_MODEL}.`,
      envVars: ["CF_ACCOUNT_ID", "CF_API_TOKEN"],
      status: chatbotStatus,
    },
    {
      navn: "Resend",
      kategori: "E-post",
      beskrivelse: "Sender personlige gjesteinvitasjoner og magic-link-innlogging til Kom´an Internal.",
      envVars: ["RESEND_API_KEY", "RESEND_EMAIL_DOMAIN"],
    },
    {
      navn: "Leaflet + OpenStreetMap",
      kategori: "Kart",
      beskrivelse: "Kartvisning på invitasjonssiden. CARTO sine gratis lys/mørk-fliser, ingen API-nøkkel.",
    },
    {
      navn: "Nominatim",
      kategori: "Geokoding",
      beskrivelse: "Adresse → koordinater for kartet, cachet 24 timer server-side. Gratis, ingen API-nøkkel.",
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Stack</h1>
        <p className="mt-1 text-sm text-foreground/60">
          Eksterne tjenester Kom´an er bygget på, og status i dag der vi faktisk måler det live.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        {tjenester.map((t) => {
          const { prikk, tekst } = statusUtseende(t.status);
          return (
            <div key={t.navn} className="rounded-xl bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium tracking-wide text-foreground/40 uppercase">{t.kategori}</p>
                  <p className="mt-0.5 font-semibold">{t.navn}</p>
                </div>
                {(() => {
                  const statusPill = (
                    <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-background px-2.5 py-1 text-xs font-medium">
                      <span className={`h-2 w-2 rounded-full ${prikk}`} aria-hidden="true" />
                      {tekst}
                    </span>
                  );
                  return t.status?.detaljer ? (
                    <HoverLabel tekst={t.status.detaljer}>{statusPill}</HoverLabel>
                  ) : (
                    statusPill
                  );
                })()}
              </div>
              <p className="mt-2 text-sm text-foreground/60">{t.beskrivelse}</p>
              {t.envVars && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {t.envVars.map((v) => (
                    <EnvBadge key={v} navn={v} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
