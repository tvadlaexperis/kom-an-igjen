"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { startRegistration } from "@simplewebauthn/browser";
import {
  fjernPasskey,
  fullforRegistrering,
  startRegistrering,
  type PasskeyEnhet,
} from "@/app/internal/passkey/actions";
import { IconFaceId, IconTrash } from "@/components/icons";
import { OSLO_TIDSSONE } from "@/lib/tidssone";
import { useWebAuthnStotte } from "@/lib/useWebAuthnStotte";

const datoFormat = new Intl.DateTimeFormat("nb-NO", { day: "numeric", month: "short", timeZone: OSLO_TIDSSONE });

// Delt med InternalLoggInnForm.tsx, som gjenbruker samme startAuthentication()-kall
// mot logg-inn-varianten av server actions — se den filen for innloggingsflyten.
// Denne komponenten er kun REGISTRERING av nye enheter for en allerede innlogget bruker.
export function LeggTilPasskeyKnapp({ enheter }: { enheter: PasskeyEnhet[] }) {
  const router = useRouter();
  const stottes = useWebAuthnStotte();
  const [laster, setLaster] = useState(false);
  const [feil, setFeil] = useState<string | null>(null);

  async function registrer() {
    setFeil(null);
    setLaster(true);
    try {
      const options = await startRegistrering();
      if ("feil" in options) {
        setFeil(options.feil);
        return;
      }
      const respons = await startRegistration({ optionsJSON: options });
      const resultat = await fullforRegistrering(respons);
      if ("feil" in resultat) {
        setFeil(resultat.feil);
        return;
      }
      router.refresh();
    } catch {
      setFeil("Kunne ikke registrere enheten. Prøv igjen.");
    } finally {
      setLaster(false);
    }
  }

  async function fjern(id: string) {
    setFeil(null);
    const resultat = await fjernPasskey(id);
    if ("feil" in resultat) {
      setFeil(resultat.feil);
      return;
    }
    router.refresh();
  }

  if (!stottes) return null;

  return (
    <section aria-labelledby="passkey-heading" className="rounded-2xl bg-surface p-4">
      <div className="flex items-center justify-between">
        <h2 id="passkey-heading" className="text-sm font-semibold">
          Enheter og Face ID
        </h2>
        <button
          type="button"
          onClick={registrer}
          disabled={laster}
          className="flex items-center gap-1.5 rounded-md text-sm font-medium text-primary outline-none transition-opacity active:opacity-60 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-primary"
        >
          <IconFaceId className="h-4 w-4" />
          {laster ? "Registrerer…" : "Legg til enhet"}
        </button>
      </div>

      {enheter.length === 0 ? (
        <p className="mt-2 text-sm text-foreground/50">
          Ingen enheter registrert ennå. Legg til denne enheten for å logge inn med Face ID/Touch ID neste gang.
        </p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2">
          {enheter.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-3 rounded-xl bg-background p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{e.enhetNavn ?? "Ukjent enhet"}</p>
                <p className="text-xs text-foreground/50">
                  Lagt til {datoFormat.format(e.opprettet)}
                  {e.sistBrukt ? ` · sist brukt ${datoFormat.format(e.sistBrukt)}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => fjern(e.id)}
                aria-label={`Fjern ${e.enhetNavn ?? "enhet"}`}
                title="Fjern enhet"
                className="shrink-0 rounded-md p-1.5 text-foreground/40 outline-none transition-colors hover:text-red-600 focus-visible:outline-2 focus-visible:outline-primary dark:hover:text-red-400"
              >
                <IconTrash className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div aria-live="polite">
        {feil && <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">{feil}</p>}
      </div>
    </section>
  );
}
