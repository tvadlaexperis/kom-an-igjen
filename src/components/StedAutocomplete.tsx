"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Adressetreff } from "@/lib/geokoding";

type Props = {
  id: string;
  name: string;
  latName: string;
  lngName: string;
  defaultValue?: string | null;
  defaultLat?: number | null;
  defaultLng?: number | null;
  required?: boolean;
  placeholder?: string;
  className: string;
};

const SOK_DELAY_MS = 300;

// Adresse-autocomplete for "Sted"-feltene i opprett/rediger-skjemaene. Fritekst
// forblir gyldig innsending (feltet er fortsatt en vanlig navngitt <input>), men
// velger arrangøren et treff fra Nominatim-listen fylles skjulte stedLat/stedLng-felt
// ut i samme slag — det er disse verdiene invitasjonssiden/kartet foretrekker
// fremfor å re-geokode teksten (se hentKoordinat() i geokoding.ts). Redigeres
// teksten fritt etter et valg, nullstilles koordinatene igjen (teksten samsvarer
// da ikke lenger garantert med et konkret punkt).
export function StedAutocomplete({
  id,
  name,
  latName,
  lngName,
  defaultValue,
  defaultLat = null,
  defaultLng = null,
  required,
  placeholder,
  className,
}: Props) {
  const [verdi, setVerdi] = useState(defaultValue ?? "");
  const [koordinat, setKoordinat] = useState<{ lat: number; lon: number } | null>(
    defaultLat !== null && defaultLng !== null ? { lat: defaultLat, lon: defaultLng } : null,
  );
  const [treff, setTreff] = useState<Adressetreff[]>([]);
  const [apen, setApen] = useState(false);
  const [aktivIndeks, setAktivIndeks] = useState(-1);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const listboxId = useId();

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      abortRef.current?.abort();
    };
  }, []);

  function sok(query: string) {
    if (timerRef.current) clearTimeout(timerRef.current);
    const trimmet = query.trim();
    if (trimmet.length < 3) {
      setTreff([]);
      setApen(false);
      return;
    }
    timerRef.current = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const res = await fetch(`/api/geokoding/sok?q=${encodeURIComponent(trimmet)}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as { treff: Adressetreff[] };
        setTreff(data.treff);
        setApen(data.treff.length > 0);
        setAktivIndeks(-1);
      } catch {
        // Avbrutt av en nyere forespørsel — ignorer stille.
      }
    }, SOK_DELAY_MS);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const ny = e.target.value;
    setVerdi(ny);
    setKoordinat(null);
    sok(ny);
  }

  function velgTreff(t: Adressetreff) {
    setVerdi(t.visningsnavn);
    setKoordinat({ lat: t.lat, lon: t.lon });
    setTreff([]);
    setApen(false);
    setAktivIndeks(-1);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!apen || treff.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setAktivIndeks((i) => (i + 1) % treff.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setAktivIndeks((i) => (i <= 0 ? treff.length - 1 : i - 1));
    } else if (e.key === "Enter" && aktivIndeks >= 0) {
      e.preventDefault();
      velgTreff(treff[aktivIndeks]);
    } else if (e.key === "Escape") {
      setApen(false);
    }
  }

  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={apen}
        aria-controls={listboxId}
        aria-activedescendant={aktivIndeks >= 0 ? `${listboxId}-${aktivIndeks}` : undefined}
        autoComplete="off"
        required={required}
        value={verdi}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onFocus={() => treff.length > 0 && setApen(true)}
        onBlur={() => setTimeout(() => setApen(false), 100)}
        placeholder={placeholder}
        className={className}
      />
      <input type="hidden" name={latName} value={koordinat?.lat ?? ""} />
      <input type="hidden" name={lngName} value={koordinat?.lon ?? ""} />

      {apen && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Adresseforslag"
          className="absolute z-20 mt-1.5 w-full overflow-hidden rounded-2xl border border-border bg-surface"
        >
          {treff.map((t, i) => (
            <li key={`${t.lat}-${t.lon}`} role="presentation">
              <button
                type="button"
                id={`${listboxId}-${i}`}
                role="option"
                aria-selected={i === aktivIndeks}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => velgTreff(t)}
                className={`w-full px-4 py-2.5 text-left text-sm transition-colors ${
                  i === aktivIndeks ? "bg-primary/10 text-primary" : "text-foreground/80"
                }`}
              >
                {t.visningsnavn}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
