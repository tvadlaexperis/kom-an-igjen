import { count, desc, ne } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import {
  aktivitetsforslag,
  arrangementer,
  forbedringsforslag,
  type ForbedringsforslagStatus,
  hendelseslogg,
  internNyheter,
  manedensAnsatt,
  organisasjoner,
  personer,
  svar,
} from "@/db/schema";
import { fullforRegistrering, hentMinePasskeyer, startRegistrering } from "@/app/internal/passkey/actions";
import { HoverLabel } from "@/components/HoverLabel";
import { HendelseJsonView } from "@/components/JsonView";
import { ManedensAnsattKort } from "@/components/ManedensAnsattKort";
import { NyheterKort } from "@/components/NyheterKort";
import { PasskeyOppfordringModal } from "@/components/PasskeyOppfordringModal";
import { hentChatbotStatus, sjekkDatabaseLive, type TjenesteStatus } from "@/lib/helsesjekk";
import { fornavnFraEpost } from "@/lib/internalBruker";
import { OSLO_TIDSSONE } from "@/lib/tidssone";

const tidFormat = new Intl.DateTimeFormat("nb-NO", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: OSLO_TIDSSONE,
});

const klokkeslettFormat = new Intl.DateTimeFormat("nb-NO", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: OSLO_TIDSSONE,
});

const OPPGAVE_KOLONNER: { status: ForbedringsforslagStatus; tittel: string }[] = [
  { status: "ny", tittel: "Ny" },
  { status: "shortlistet", tittel: "Vurderes" },
  { status: "pagar", tittel: "Pågår" },
  { status: "ferdig", tittel: "Ferdig" },
];

function statusUtseende(status: TjenesteStatus) {
  if (status.oppe) return { prikk: "bg-emerald-500", tekst: "Oppe" };
  if (status.ukjent) return { prikk: "bg-amber-500", tekst: "Ukjent" };
  return { prikk: "bg-red-500", tekst: "Nede" };
}

function StatusPille({ navn, status }: { navn: string; status: TjenesteStatus }) {
  const { prikk, tekst } = statusUtseende(status);
  const hoverTekst = [`${navn}: ${tekst}`, status.detaljer, `sist sjekket ${klokkeslettFormat.format(status.sjekketTid)}`]
    .filter(Boolean)
    .join(" · ");

  return (
    <HoverLabel tekst={hoverTekst}>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-background px-2.5 py-1 text-xs font-medium text-foreground/70">
        <span className="relative flex h-1.5 w-1.5 shrink-0" aria-hidden="true">
          <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${prikk}`} />
          <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${prikk}`} />
        </span>
        {navn}: <span className="font-semibold text-foreground">{tekst}</span>
      </span>
    </HoverLabel>
  );
}

function TallTile({ navn, verdi }: { navn: string; verdi: number }) {
  return (
    <div className="min-w-27.5 flex-1 rounded-xl bg-background p-2.5">
      <p className="truncate text-[11px] font-medium uppercase tracking-wide text-foreground/40">{navn}</p>
      <p className="text-lg font-semibold tabular-nums">{verdi}</p>
    </div>
  );
}

export default async function InternalDashbord() {
  const [
    dbStatus,
    chatbotStatus,
    orgAntall,
    arrAntall,
    personAntall,
    svarAntall,
    forslagAntall,
    sisteHendelser,
    nyesteAnsatt,
    tavleForhandsvisning,
    nyheter,
    minePasskeyer,
  ] = await Promise.all([
    sjekkDatabaseLive(),
    hentChatbotStatus(),
    db.select({ verdi: count() }).from(organisasjoner),
    db.select({ verdi: count() }).from(arrangementer),
    db.select({ verdi: count() }).from(personer),
    db.select({ verdi: count() }).from(svar),
    db.select({ verdi: count() }).from(aktivitetsforslag),
    db.select().from(hendelseslogg).orderBy(desc(hendelseslogg.opprettet)).limit(5),
    db.select().from(manedensAnsatt).orderBy(desc(manedensAnsatt.opprettet)).limit(1),
    db
      .select()
      .from(forbedringsforslag)
      .where(ne(forbedringsforslag.status, "forkastet"))
      .orderBy(desc(forbedringsforslag.oppdatert)),
    db.select().from(internNyheter).orderBy(desc(internNyheter.opprettet)).limit(5),
    hentMinePasskeyer(),
  ]);

  const noekkeltall = [
    { navn: "Organisasjoner", verdi: orgAntall[0]?.verdi ?? 0 },
    { navn: "Arrangementer", verdi: arrAntall[0]?.verdi ?? 0 },
    { navn: "Personer", verdi: personAntall[0]?.verdi ?? 0 },
    { navn: "Svar", verdi: svarAntall[0]?.verdi ?? 0 },
    { navn: "Aktivitetsforslag", verdi: forslagAntall[0]?.verdi ?? 0 },
  ];

  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-xl font-semibold tracking-tight">Oversikt</h1>

      <section aria-labelledby="status-heading" className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-surface px-4 py-2.5">
        <h2 id="status-heading" className="shrink-0 text-xs font-semibold uppercase tracking-wide text-foreground/40">
          Status
        </h2>
        <StatusPille navn="Database" status={dbStatus} />
        <StatusPille navn="Chatbot" status={chatbotStatus} />
      </section>

      <section aria-labelledby="statistikk-heading" className="rounded-2xl bg-surface p-3">
        <h2 id="statistikk-heading" className="text-sm font-semibold">
          Statistikk
        </h2>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {noekkeltall.map((n) => (
            <TallTile key={n.navn} navn={n.navn} verdi={n.verdi} />
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <ManedensAnsattKort
          navn={nyesteAnsatt[0]?.navn ?? null}
          begrunnelse={nyesteAnsatt[0]?.begrunnelse ?? null}
        />

        <NyheterKort nyheter={nyheter} />
      </div>

      <PasskeyOppfordringModal
        harPasskeys={minePasskeyer.length > 0}
        actions={{ startRegistrering, fullforRegistrering }}
      />

      <section aria-labelledby="oppgaver-heading" className="rounded-2xl bg-surface p-3">
        <div className="flex items-center justify-between">
          <h2 id="oppgaver-heading" className="text-sm font-semibold">
            Oppgaver
          </h2>
          <Link
            href="/internal/forbedringsforslag"
            className="rounded-md text-sm font-medium text-primary outline-none focus-visible:outline-2 focus-visible:outline-primary"
          >
            Se full tavle
          </Link>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-4">
          {OPPGAVE_KOLONNER.map((kol) => {
            const forslag = tavleForhandsvisning.filter((f) => f.status === kol.status);
            const synlige = forslag.slice(0, 4);
            return (
              <div key={kol.status} className="flex min-h-32 flex-col gap-1.5 rounded-xl bg-background p-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-foreground/70">{kol.tittel}</p>
                  <span className="text-xs text-foreground/40">{forslag.length}</span>
                </div>
                <div className="flex flex-col gap-1.5">
                  {synlige.length === 0 ? (
                    <p className="text-xs text-foreground/40">Ingen her.</p>
                  ) : (
                    synlige.map((f) => (
                      <div key={f.id} className="rounded-lg bg-surface px-2.5 py-2">
                        <p className="truncate text-xs text-foreground/80">{f.tekst}</p>
                        <p className="mt-1 truncate text-[11px] text-foreground/40">
                          {f.eier ? fornavnFraEpost(f.eier) : "Ikke tildelt"}
                        </p>
                      </div>
                    ))
                  )}
                  {forslag.length > synlige.length && (
                    <p className="text-xs text-foreground/40">+{forslag.length - synlige.length} mer</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="hendelser-heading" className="rounded-xl bg-surface p-3">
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
                {h.detaljer && (
                  <div className="mt-2 overflow-x-auto rounded-lg bg-surface p-2 font-mono text-xs">
                    <HendelseJsonView data={h.detaljer} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
