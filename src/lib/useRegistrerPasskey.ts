"use client";

import { useState } from "react";
import { startRegistration } from "@simplewebauthn/browser";
import type { PasskeyRegistreringActions } from "@/lib/passkeyTyper";

// Delt mellom LeggTilPasskeyKnapp (profilsiden) og PasskeyOppfordringModal
// (auto-vist etter innlogging) — begge trenger nøyaktig samme
// registrer→verifiser-runde, kun UI-en rundt er forskjellig. `actions` sendes
// inn av kalleren (/internal eller org) i stedet for å importeres direkte her,
// se validated-roaming-falcon.md Del 5.
export function useRegistrerPasskey(actions: PasskeyRegistreringActions, paaFullfort: () => void) {
  const [laster, setLaster] = useState(false);
  const [feil, setFeil] = useState<string | null>(null);

  async function registrer() {
    setFeil(null);
    setLaster(true);
    try {
      const options = await actions.startRegistrering();
      if ("feil" in options) {
        setFeil(options.feil);
        return;
      }
      const respons = await startRegistration({ optionsJSON: options });
      const resultat = await actions.fullforRegistrering(respons);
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
