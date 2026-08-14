"use client";

import { useSyncExternalStore } from "react";
import { IconMoon, IconSun, IconSystem } from "@/components/icons";

type Tema = "system" | "lys" | "mork";

const STORAGE_KEY = "event-theme";
const rekkefolge: Tema[] = ["system", "lys", "mork"];

function bruk(tema: Tema) {
  const root = document.documentElement;
  if (tema === "system") {
    root.removeAttribute("data-theme");
  } else {
    root.setAttribute("data-theme", tema === "lys" ? "light" : "dark");
  }
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getSnapshot(): Tema {
  const lagret = localStorage.getItem(STORAGE_KEY) as Tema | null;
  return lagret && rekkefolge.includes(lagret) ? lagret : "system";
}

function getServerSnapshot(): Tema {
  return "system";
}

const ikon: Record<Tema, typeof IconSystem> = { system: IconSystem, lys: IconSun, mork: IconMoon };
const etikett: Record<Tema, string> = {
  system: "Følger systeminnstilling",
  lys: "Lyst tema",
  mork: "Mørkt tema",
};

export function ThemeToggle() {
  const tema = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const Ikon = ikon[tema];

  function bytt() {
    const neste = rekkefolge[(rekkefolge.indexOf(tema) + 1) % rekkefolge.length];
    localStorage.setItem(STORAGE_KEY, neste);
    window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY }));
    bruk(neste);
  }

  return (
    <button
      type="button"
      onClick={bytt}
      aria-label={`Tema: ${etikett[tema]}. Trykk for å bytte.`}
      title={etikett[tema]}
      className="flex h-11 w-11 items-center justify-center rounded-full bg-surface text-foreground"
    >
      <Ikon />
    </button>
  );
}
