"use client";

import { useState, useTransition } from "react";
import { endreForbedringsforslagEier, endreForbedringsforslagStatus } from "@/app/internal/forbedringsforslag/actions";
import type { forbedringsforslag, ForbedringsforslagStatus } from "@/db/schema";
import { fornavnFraEpost } from "@/lib/internalBruker";
import { OSLO_TIDSSONE } from "@/lib/tidssone";

type Forslag = typeof forbedringsforslag.$inferSelect;
type Bruker = { epost: string; fornavn: string };

const datoFormat = new Intl.DateTimeFormat("nb-NO", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: OSLO_TIDSSONE,
});

const KOLONNER: { status: ForbedringsforslagStatus; tittel: string }[] = [
  { status: "ny", tittel: "Ny" },
  { status: "shortlistet", tittel: "Vurderes" },
  { status: "pagar", tittel: "Pågår" },
  { status: "ferdig", tittel: "Ferdig" },
];

export function ForbedringsforslagTavle({
  alle: alleFraServer,
  brukere,
}: {
  alle: Forslag[];
  brukere: Bruker[];
}) {
  const [alle, setAlle] = useState(alleFraServer);
  const [forrigeFraServer, setForrigeFraServer] = useState(alleFraServer);
  const [dragOverStatus, setDragOverStatus] = useState<ForbedringsforslagStatus | null>(null);
  const [, startTransition] = useTransition();

  if (alleFraServer !== forrigeFraServer) {
    setForrigeFraServer(alleFraServer);
    setAlle(alleFraServer);
  }

  function flytt(id: string, nyStatus: ForbedringsforslagStatus) {
    setAlle((forrige) =>
      forrige.map((f) => (f.id === id ? { ...f, status: nyStatus, oppdatert: new Date() } : f)),
    );
    startTransition(() => {
      endreForbedringsforslagStatus(id, nyStatus);
    });
  }

  function settEier(id: string, eier: string | null) {
    setAlle((forrige) => forrige.map((f) => (f.id === id ? { ...f, eier, oppdatert: new Date() } : f)));
    startTransition(() => {
      endreForbedringsforslagEier(id, eier);
    });
  }

  function dropHandlers(status: ForbedringsforslagStatus) {
    return {
      onDragOver: (e: React.DragEvent) => {
        e.preventDefault();
        setDragOverStatus(status);
      },
      onDragLeave: () => setDragOverStatus((s) => (s === status ? null : s)),
      onDrop: (e: React.DragEvent) => {
        e.preventDefault();
        setDragOverStatus(null);
        const id = e.dataTransfer.getData("text/plain");
        if (id) flytt(id, status);
      },
    };
  }

  const forkastet = alle.filter((f) => f.status === "forkastet");

  return (
    <>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        {KOLONNER.map((kol) => {
          const forslag = alle.filter((f) => f.status === kol.status);
          return (
            <section
              key={kol.status}
              aria-labelledby={`kolonne-${kol.status}`}
              {...dropHandlers(kol.status)}
              className={`flex flex-col gap-3 rounded-2xl bg-surface p-4 outline-2 -outline-offset-2 outline-transparent transition-colors ${
                dragOverStatus === kol.status ? "outline-primary" : ""
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 id={`kolonne-${kol.status}`} className="text-sm font-semibold">
                  {kol.tittel}
                </h2>
                <span className="text-xs text-foreground/40">{forslag.length}</span>
              </div>
              <div className="flex flex-col gap-2">
                {forslag.length === 0 ? (
                  <p className="text-xs text-foreground/40">Ingen her.</p>
                ) : (
                  forslag.map((f) => (
                    <div
                      key={f.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", f.id);
                        e.dataTransfer.effectAllowed = "move";
                      }}
                      className="cursor-grab overflow-hidden rounded-xl bg-background p-3 active:cursor-grabbing"
                    >
                      <p className="text-sm text-foreground/80">{f.tekst}</p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-xs text-foreground/40">{datoFormat.format(f.oppdatert)}</span>
                        <select
                          value={f.eier ?? ""}
                          onChange={(e) => settEier(f.id, e.target.value || null)}
                          onPointerDown={(e) => e.stopPropagation()}
                          aria-label="Eier"
                          className="rounded-lg bg-surface px-2 py-1 text-xs text-foreground/80 outline-none focus-visible:outline-2 focus-visible:outline-primary"
                        >
                          <option value="">Ikke tildelt</option>
                          {f.eier && !brukere.some((b) => b.epost === f.eier) && (
                            <option value={f.eier}>{fornavnFraEpost(f.eier)}</option>
                          )}
                          {brukere.map((b) => (
                            <option key={b.epost} value={b.epost}>
                              {b.fornavn}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>

      <section
        aria-labelledby="kolonne-forkastet"
        {...dropHandlers("forkastet")}
        className={`rounded-2xl bg-surface/50 p-4 opacity-60 outline-2 -outline-offset-2 outline-transparent transition-colors ${
          dragOverStatus === "forkastet" ? "opacity-100 outline-primary" : ""
        }`}
      >
        <h2 id="kolonne-forkastet" className="text-sm font-semibold">
          Forkastet ({forkastet.length})
        </h2>
        {forkastet.length === 0 ? (
          <p className="mt-2 text-xs text-foreground/40">Dra et kort hit for å forkaste det.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-1.5">
            {forkastet.map((f) => (
              <li key={f.id} className="truncate text-xs text-foreground/50">
                {f.tekst}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
