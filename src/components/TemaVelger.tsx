"use client";

import { useSyncExternalStore } from "react";
import { HoverLabel } from "@/components/HoverLabel";
import { IconMoon, IconSun, IconSystem } from "@/components/icons";

type Tema = "system" | "lys" | "mork";

const TEMA_KEY = "event-theme";
const temaRekkefolge: Tema[] = ["system", "lys", "mork"];

// Matcher fargene i viewport.themeColor (src/app/layout.tsx) — et eksplisitt
// tema-valg skal overstyre OS-innstillingen, ikke bare de statiske media-query-taggene.
const TEMA_FARGE: Record<"light" | "dark", string> = { light: "#6b0000", dark: "#e05252" };

function brukTema(tema: Tema) {
  const root = document.documentElement;
  if (tema === "system") {
    root.removeAttribute("data-theme");
    document.head.querySelector('meta[name="theme-color"][data-dynamic]')?.remove();
    return;
  }
  const modus = tema === "lys" ? "light" : "dark";
  root.setAttribute("data-theme", modus);
  let meta = document.head.querySelector<HTMLMetaElement>('meta[name="theme-color"][data-dynamic]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.setAttribute("name", "theme-color");
    meta.setAttribute("data-dynamic", "");
    document.head.appendChild(meta);
  }
  meta.setAttribute("content", TEMA_FARGE[modus]);
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function temaSnapshot(): Tema {
  const lagret = localStorage.getItem(TEMA_KEY) as Tema | null;
  return lagret && temaRekkefolge.includes(lagret) ? lagret : "system";
}
function temaServerSnapshot(): Tema {
  return "system";
}

const temaIkon: Record<Tema, typeof IconSystem> = { system: IconSystem, lys: IconSun, mork: IconMoon };
const temaEtikett: Record<Tema, string> = {
  system: "Følger systeminnstilling",
  lys: "Lyst tema",
  mork: "Mørkt tema",
};

export function TemaVelger() {
  const tema = useSyncExternalStore(subscribe, temaSnapshot, temaServerSnapshot);

  function velgTema(neste: Tema) {
    localStorage.setItem(TEMA_KEY, neste);
    window.dispatchEvent(new StorageEvent("storage", { key: TEMA_KEY }));
    brukTema(neste);
  }

  return (
    <div className="flex flex-col gap-2 px-2 py-1.5">
      <span className="px-2 text-xs font-medium text-foreground/50">Tema</span>
      <div role="radiogroup" aria-label="Velg tema" className="flex gap-1.5">
        {temaRekkefolge.map((t) => {
          const Ikon = temaIkon[t];
          const valgt = tema === t;
          return (
            <HoverLabel key={t} tekst={temaEtikett[t]} className="flex-1">
              <button
                type="button"
                role="radio"
                aria-checked={valgt}
                onClick={() => velgTema(t)}
                className={`flex h-10 w-full items-center justify-center rounded-xl text-sm font-medium transition-colors ${
                  valgt
                    ? "bg-primary text-primary-foreground hover:bg-primary-hover active:opacity-80"
                    : "bg-background text-foreground hover:bg-primary-hover/15 active:bg-primary-hover/25"
                }`}
              >
                <Ikon className="h-4 w-4" />
              </button>
            </HoverLabel>
          );
        })}
      </div>
    </div>
  );
}
