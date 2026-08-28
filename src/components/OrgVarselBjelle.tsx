"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { hentVarsler, type Varsel } from "@/app/(app)/orgVarselActions";
import { IconBell } from "@/components/icons";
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
export function OrgVarselBjelle({ glass = false, invers = false }: { glass?: boolean; invers?: boolean }) {
  const [data, setData] = useState<{ antall: number; varsler: Varsel[] } | null>(null);
  const [apen, setApen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let aktiv = true;
    hentVarsler().then((resultat) => {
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
        aria-label={data.antall > 0 ? `Varslinger, ${data.antall} nye` : "Varslinger"}
        aria-expanded={apen}
        aria-haspopup="true"
        title="Varslinger"
        className={`relative inline-flex shrink-0 items-center justify-center rounded-full outline-none transition-colors focus-visible:outline-2 ${
          invers
            ? "text-primary-foreground/80 hover:bg-primary-foreground/15 hover:text-primary-foreground active:bg-primary-foreground/25 focus-visible:outline-primary-foreground"
            : "text-foreground/70 hover:bg-primary-hover/15 hover:text-foreground active:bg-primary-hover/25 focus-visible:outline-primary"
        } ${glass ? "glass-30 h-12 w-12" : "h-11 w-11"}`}
      >
        <IconBell className={glass ? "h-6 w-6" : "h-5 w-5"} />
        {data.antall > 0 && (
          <span
            className={`absolute flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold ${invers ? "bg-primary-foreground text-primary" : "bg-primary text-primary-foreground"} ${glass ? "top-2 right-2" : "top-1.5 right-1.5"}`}
          >
            {data.antall}
          </span>
        )}
      </button>

      {apen && (
        <div
          role="dialog"
          aria-label="Varslinger"
          className="absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-border bg-surface p-2"
        >
          <p className="px-2 py-1.5 text-sm font-semibold">Varslinger</p>
          {data.varsler.length === 0 ? (
            <p className="px-2 py-3 text-sm text-foreground/50">Ingen nye varslinger.</p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {data.varsler.map((v) => (
                <li key={v.id}>
                  <Link
                    href={v.href}
                    onClick={() => setApen(false)}
                    className="block rounded-xl bg-background px-3 py-2 outline-none transition-colors hover:bg-primary-hover/15 active:bg-primary-hover/25 focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <p className="text-sm font-medium">
                      {v.fremhevet && v.tittel.startsWith(v.fremhevet) ? (
                        <>
                          <span className="text-primary">{v.fremhevet}</span>
                          {v.tittel.slice(v.fremhevet.length)}
                        </>
                      ) : (
                        v.tittel
                      )}
                    </p>
                    {v.undertekst && <p className="truncate text-sm text-foreground/60">{v.undertekst}</p>}
                    {v.opprettet !== undefined && (
                      <p className="text-xs text-foreground/40">{datoFormat.format(v.opprettet)}</p>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
