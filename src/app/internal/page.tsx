import { count, desc } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import {
  aktivitetsforslag,
  arrangementer,
  hendelseslogg,
  organisasjoner,
  personer,
  svar,
} from "@/db/schema";
import { hentChatbotStatus, sjekkDatabaseLive, type TjenesteStatus } from "@/lib/helsesjekk";

const tidFormat = new Intl.DateTimeFormat("nb-NO", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const klokkeslettFormat = new Intl.DateTimeFormat("nb-NO", { hour: "2-digit", minute: "2-digit" });

function statusUtseende(status: TjenesteStatus) {
  if (status.oppe) return { prikk: "bg-emerald-500", tekst: "Oppe" };
  if (status.ukjent) return { prikk: "bg-amber-500", tekst: "Ukjent" };
  return { prikk: "bg-red-500", tekst: "Nede" };
}

function StatusKort({ navn, status }: { navn: string; status: TjenesteStatus }) {
  const { prikk, tekst } = statusUtseende(status);
  const hoverTekst = [`${navn}: ${tekst}`, status.detaljer, `sist sjekket ${klokkeslettFormat.format(status.sjekketTid)}`]
    .filter(Boolean)
    .join(" · ");

  return (
    <div title={hoverTekst} className="flex items-center justify-between gap-2 rounded-xl bg-surface p-3">
      <p className="truncate text-xs text-foreground/60">{navn}</p>
      <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
        <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${prikk}`} />
        <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${prikk}`} />
      </span>
      <span className="sr-only">{tekst}</span>
    </div>
  );
}

export default async function InternalDashbord() {
  const [dbStatus, chatbotStatus, orgAntall, arrAntall, personAntall, svarAntall, forslagAntall, sisteHendelser] =
    await Promise.all([
      sjekkDatabaseLive(),
      hentChatbotStatus(),
      db.select({ verdi: count() }).from(organisasjoner),
      db.select({ verdi: count() }).from(arrangementer),
      db.select({ verdi: count() }).from(personer),
      db.select({ verdi: count() }).from(svar),
      db.select({ verdi: count() }).from(aktivitetsforslag),
      db.select().from(hendelseslogg).orderBy(desc(hendelseslogg.opprettet)).limit(5),
    ]);

  const noekkeltall = [
    { navn: "Organisasjoner", verdi: orgAntall[0]?.verdi ?? 0 },
    { navn: "Arrangementer", verdi: arrAntall[0]?.verdi ?? 0 },
    { navn: "Personer", verdi: personAntall[0]?.verdi ?? 0 },
    { navn: "Svar", verdi: svarAntall[0]?.verdi ?? 0 },
    { navn: "Aktivitetsforslag", verdi: forslagAntall[0]?.verdi ?? 0 },
  ];

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold tracking-tight">Oversikt</h1>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-7">
        <div className="sm:col-span-1">
          <StatusKort navn="Database" status={dbStatus} />
        </div>
        <div className="sm:col-span-1">
          <StatusKort navn="Chatbot" status={chatbotStatus} />
        </div>
        {noekkeltall.map((n) => (
          <div key={n.navn} className="flex items-center justify-between gap-2 rounded-xl bg-surface p-3">
            <p className="text-xs text-foreground/60">{n.navn}</p>
            <p className="text-lg font-semibold tabular-nums">{n.verdi}</p>
          </div>
        ))}
      </div>

      <section aria-labelledby="hendelser-heading" className="rounded-xl bg-surface p-4">
        <div className="flex items-center justify-between">
          <h2 id="hendelser-heading" className="text-sm font-semibold">
            Siste hendelser
          </h2>
          <Link
            href="/internal/logger"
            className="rounded-md text-sm font-medium text-primary outline-none focus-visible:outline-2 focus-visible:outline-primary"
          >
            Se full logg
          </Link>
        </div>
        {sisteHendelser.length === 0 ? (
          <p className="mt-2 text-sm text-foreground/50">Ingen feil logget ennå.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-1.5">
            {sisteHendelser.map((h) => (
              <li key={h.id} className="rounded-lg bg-background p-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                      {h.tjeneste}
                    </span>
                    <span className="truncate text-sm text-foreground/70">{h.melding}</span>
                  </div>
                  <span className="shrink-0 text-xs text-foreground/40">{tidFormat.format(h.opprettet)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
