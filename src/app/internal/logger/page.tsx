import { desc } from "drizzle-orm";
import { db } from "@/db";
import { hendelseslogg } from "@/db/schema";
import { HendelseJsonView } from "@/components/JsonView";
import { MobilTilbakeTil } from "@/components/MobilTilbakeTil";
import { OSLO_TIDSSONE } from "@/lib/tidssone";

const tidFormat = new Intl.DateTimeFormat("nb-NO", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: OSLO_TIDSSONE,
});

export default async function LoggerSide() {
  const rader = await db.select().from(hendelseslogg).orderBy(desc(hendelseslogg.opprettet));

  return (
    <div className="flex flex-col gap-4">
      <MobilTilbakeTil href="/internal" />
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Logger</h1>
        <p className="mt-1 text-sm text-foreground/60">
          Kun feil fra eksterne tjenester (chatbot, geokoding) logges her — ingen feil betyr ingen rader.
        </p>
      </div>
      {rader.length === 0 ? (
        <p className="rounded-2xl bg-surface p-4 text-sm text-foreground/50">Ingen feil logget ennå.</p>
      ) : (
        <section className="rounded-2xl bg-surface p-5">
          <ul className="flex flex-col divide-y divide-border">
            {rader.map((h) => (
              <li key={h.id} className="min-w-0 py-3">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                      {h.tjeneste}
                    </span>
                    <span className="min-w-0 text-sm wrap-break-word text-foreground/80">{h.melding}</span>
                  </div>
                  <span className="shrink-0 text-xs text-foreground/40">{tidFormat.format(h.opprettet)}</span>
                </div>
                {h.detaljer && (
                  <div className="mt-2 overflow-x-auto rounded-lg bg-background p-2.5 font-mono text-xs">
                    <HendelseJsonView data={h.detaljer} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
