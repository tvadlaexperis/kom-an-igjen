"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { hentForslagVarsler, type ForslagVarsel } from "@/app/(app)/orgVarselActions";
import { IconBell } from "@/components/icons";
import { STANDARD_ORG_SLUG } from "@/lib/orgKonstant";
import { OSLO_TIDSSONE } from "@/lib/tidssone";

const datoFormat = new Intl.DateTimeFormat("nb-NO", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: OSLO_TIDSSONE,
});

// Vises i den globale app-headeren på alle sider, men kun når man faktisk er
// innlogget i org-sesjonen — usynlig på offentlige gjeste-/markedsføringssider.
export function OrgVarselBjelle() {
  const [data, setData] = useState<{ antall: number; forslag: ForslagVarsel[] } | null>(null);
  const [apen, setApen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let aktiv = true;
    hentForslagVarsler().then((resultat) => {
      if (aktiv) setData(resultat);
    });
    return () => {
      aktiv = false;
    };
  }, []);

  useEffect(() => {
    if (!apen) return;
    function onPointerDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setApen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setApen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [apen]);

  if (data === null) return null;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setApen((v) => !v)}
        aria-label={data.antall > 0 ? `Innkommende forslag, ${data.antall} nye` : "Innkommende forslag"}
        aria-expanded={apen}
        aria-haspopup="true"
        title="Innkommende forslag"
        className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-foreground/70 outline-none transition-colors hover:bg-primary-hover/15 hover:text-foreground active:bg-primary-hover/25 focus-visible:outline-2 focus-visible:outline-primary"
      >
        <IconBell className="h-5 w-5" />
        {data.antall > 0 && (
          <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
            {data.antall}
          </span>
        )}
      </button>

      {apen && (
        <div
          role="dialog"
          aria-label="Innkommende forslag"
          className="absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl bg-surface p-2 shadow-lg"
        >
          <p className="px-2 py-1.5 text-sm font-semibold">Aktivitetsforslag</p>
          {data.forslag.length === 0 ? (
            <p className="px-2 py-3 text-sm text-foreground/50">Ingen nye forslag ennå.</p>
          ) : (
            <ul className="flex flex-col gap-0.5">
              {data.forslag.map((f) => (
                <li key={f.id}>
                  <Link
                    href={`/${STANDARD_ORG_SLUG}/forslag-oversikt`}
                    onClick={() => setApen(false)}
                    className="block rounded-xl px-2 py-2 outline-none transition-colors hover:bg-primary-hover/15 active:bg-primary-hover/25 focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <p className="text-sm font-medium">Nytt aktivitetsforslag</p>
                    <p className="truncate text-sm text-foreground/60">{f.tekst}</p>
                    <p className="text-xs text-foreground/40">{datoFormat.format(f.opprettet)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link
            href={`/${STANDARD_ORG_SLUG}/forslag-oversikt`}
            onClick={() => setApen(false)}
            className="mt-1 block rounded-xl px-2 py-2 text-center text-sm font-medium text-primary outline-none transition-colors hover:bg-primary-hover/15 active:bg-primary-hover/25 focus-visible:outline-2 focus-visible:outline-primary"
          >
            Se alle forslag →
          </Link>
        </div>
      )}
    </div>
  );
}
