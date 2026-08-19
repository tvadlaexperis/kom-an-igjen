import { desc } from "drizzle-orm";
import { db } from "@/db";
import { hendelseslogg } from "@/db/schema";

const tidFormat = new Intl.DateTimeFormat("nb-NO", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export default async function LoggerSide() {
  const rader = await db.select().from(hendelseslogg).orderBy(desc(hendelseslogg.opprettet));

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Logger</h1>
        <p className="mt-1 text-sm text-foreground/60">
          Kun feil fra eksterne tjenester (chatbot, geokoding) logges her — ingen feil betyr ingen rader.
        </p>
      </div>
      {rader.length === 0 ? (
        <p className="rounded-2xl bg-surface p-4 text-sm text-foreground/50">Ingen feil logget ennå.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rader.map((h) => (
            <li key={h.id} className="rounded-xl bg-surface p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                    {h.tjeneste}
                  </span>
                  <span className="text-sm text-foreground/80">{h.melding}</span>
                </div>
                <span className="shrink-0 text-xs text-foreground/40">{tidFormat.format(h.opprettet)}</span>
              </div>
              {h.detaljer && (
                <pre className="mt-2 overflow-x-auto rounded-lg bg-background p-2.5 text-xs text-foreground/70">
                  {JSON.stringify(h.detaljer, null, 2)}
                </pre>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
