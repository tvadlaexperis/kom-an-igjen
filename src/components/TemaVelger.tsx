"use client";

import { useSyncExternalStore } from "react";
import { IconMoon, IconSun, IconSystem } from "@/components/icons";

type Tema = "system" | "lys" | "mork";

const TEMA_KEY = "event-theme";
const temaRekkefolge: Tema[] = ["system", "lys", "mork"];

function brukTema(tema: Tema) {
  const root = document.documentElement;
  if (tema === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", tema === "lys" ? "light" : "dark");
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
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={valgt}
              onClick={() => velgTema(t)}
              title={temaEtikett[t]}
              className={`flex h-10 flex-1 items-center justify-center rounded-xl text-sm font-medium transition-colors ${
                valgt ? "bg-primary text-primary-foreground hover:bg-primary-hover" : "bg-background text-foreground"
              }`}
            >
              <Ikon className="h-4 w-4" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
