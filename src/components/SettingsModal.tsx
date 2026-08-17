"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { IconClose, IconMoon, IconSettings, IconSun, IconSystem } from "@/components/icons";

type Tema = "system" | "lys" | "mork";

const TEMA_KEY = "event-theme";
const FARGE_KEY = "event-primary-color";
const temaRekkefolge: Tema[] = ["system", "lys", "mork"];

const FORHANDSVALGTE_FARGER: { navn: string; verdi: string | null; swatch: string }[] = [
  { navn: "Blå (standard)", verdi: null, swatch: "#007aff" },
  { navn: "Indigo", verdi: "#5e5ce6", swatch: "#5e5ce6" },
  { navn: "Lilla", verdi: "#af52de", swatch: "#af52de" },
  { navn: "Rosa", verdi: "#ff375f", swatch: "#ff375f" },
  { navn: "Oransje", verdi: "#ff9500", swatch: "#ff9500" },
  { navn: "Grønn", verdi: "#34c759", swatch: "#34c759" },
  { navn: "Bordeaux", verdi: "#6b0000", swatch: "#6b0000" },
];

function hexTilRgb(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function relativLuminans(hex: string): number {
  const { r, g, b } = hexTilRgb(hex);
  const [rl, gl, bl] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * rl + 0.7152 * gl + 0.0722 * bl;
}

function kontrastForgrunn(hex: string): string {
  return relativLuminans(hex) > 0.4 ? "#1d1d1f" : "#ffffff";
}

function brukPrimaerfarge(hex: string | null) {
  const root = document.documentElement;
  if (hex) {
    root.style.setProperty("--primary", hex);
    root.style.setProperty("--primary-foreground", kontrastForgrunn(hex));
  } else {
    root.style.removeProperty("--primary");
    root.style.removeProperty("--primary-foreground");
  }
}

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

function fargeSnapshot(): string | null {
  return localStorage.getItem(FARGE_KEY);
}
function fargeServerSnapshot(): string | null {
  return null;
}

const temaIkon: Record<Tema, typeof IconSystem> = { system: IconSystem, lys: IconSun, mork: IconMoon };
const temaEtikett: Record<Tema, string> = {
  system: "Følger systeminnstilling",
  lys: "Lyst tema",
  mork: "Mørkt tema",
};

export function SettingsModal() {
  const [apen, setApen] = useState(false);
  const lukkKnappRef = useRef<HTMLButtonElement>(null);
  const tema = useSyncExternalStore(subscribe, temaSnapshot, temaServerSnapshot);
  const farge = useSyncExternalStore(subscribe, fargeSnapshot, fargeServerSnapshot);
  const headingId = useId();

  useEffect(() => {
    if (!apen) return;
    lukkKnappRef.current?.focus();
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setApen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [apen]);

  function velgTema(neste: Tema) {
    localStorage.setItem(TEMA_KEY, neste);
    window.dispatchEvent(new StorageEvent("storage", { key: TEMA_KEY }));
    brukTema(neste);
  }

  function velgFarge(hex: string | null) {
    if (hex) localStorage.setItem(FARGE_KEY, hex);
    else localStorage.removeItem(FARGE_KEY);
    window.dispatchEvent(new StorageEvent("storage", { key: FARGE_KEY }));
    brukPrimaerfarge(hex);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setApen(true)}
        aria-label="Åpne innstillinger"
        aria-haspopup="dialog"
        title="Innstillinger"
        className="flex h-11 w-11 items-center justify-center rounded-full bg-surface text-foreground transition-colors hover:bg-primary-hover/15"
      >
        <IconSettings />
      </button>

      {apen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setApen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={headingId}
            className="w-full max-w-md rounded-2xl bg-surface p-5 shadow-lg"
          >
            <div className="flex items-center justify-between">
              <h2 id={headingId} className="text-lg font-semibold tracking-tight">
                Innstillinger
              </h2>
              <button
                ref={lukkKnappRef}
                type="button"
                onClick={() => setApen(false)}
                aria-label="Lukk innstillinger"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-background text-foreground"
              >
                <IconClose className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 flex flex-col gap-2">
              <span className="text-sm font-medium text-foreground/60">Tema</span>
              <div role="radiogroup" aria-label="Velg tema" className="flex gap-2">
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
                      className={`flex h-11 flex-1 items-center justify-center rounded-xl text-sm font-medium transition-colors ${
                        valgt
                          ? "bg-primary text-primary-foreground hover:bg-primary-hover"
                          : "bg-background text-foreground"
                      }`}
                    >
                      <Ikon className="h-4 w-4" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2">
              <span className="text-sm font-medium text-foreground/60">Aksentfarge</span>
              <div role="radiogroup" aria-label="Velg aksentfarge" className="flex flex-wrap gap-3">
                {FORHANDSVALGTE_FARGER.map((f) => {
                  const valgt = farge === f.verdi;
                  return (
                    <button
                      key={f.navn}
                      type="button"
                      role="radio"
                      aria-checked={valgt}
                      aria-label={f.navn}
                      title={f.navn}
                      onClick={() => velgFarge(f.verdi)}
                      style={{ backgroundColor: f.swatch }}
                      className={`h-9 w-9 shrink-0 rounded-full outline-none transition-transform ${
                        valgt ? "scale-110 ring-2 ring-foreground/60 ring-offset-2 ring-offset-surface" : ""
                      }`}
                    />
                  );
                })}
                <label
                  className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-background text-foreground/60"
                  title="Egendefinert farge"
                >
                  <span aria-hidden="true" className="text-base leading-none">
                    +
                  </span>
                  <span className="sr-only">Velg egendefinert aksentfarge</span>
                  <input
                    type="color"
                    value={farge ?? "#007aff"}
                    onChange={(e) => velgFarge(e.target.value)}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
