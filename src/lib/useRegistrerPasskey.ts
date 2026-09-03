"use client";

import { useState } from "react";
import { startRegistration } from "@simplewebauthn/browser";
import { fullforRegistrering, startRegistrering } from "@/app/internal/passkey/actions";

// Delt mellom LeggTilPasskeyKnapp (profilsiden) og PasskeyOppfordringModal
// (auto-vist etter innlogging) — begge trenger nøyaktig samme
// registrer→verifiser-runde, kun UI-en rundt er forskjellig.
export function useRegistrerPasskey(paaFullfort: () => void) {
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
      paaFullfort();
    } catch {
      setFeil("Kunne ikke registrere enheten. Prøv igjen.");
    } finally {
      setLaster(false);
    }
  }

  return { registrer, laster, feil, setFeil };
}
