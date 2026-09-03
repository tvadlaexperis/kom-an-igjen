"use client";

import { useSyncExternalStore } from "react";
import { browserSupportsWebAuthn } from "@simplewebauthn/browser";

const ingenAbonnement = () => () => {};

// Feature-deteksjon som må kjøre client-side (server har ingen navigator.credentials).
// useSyncExternalStore gir riktig SSR/hydrerings-oppførsel (false på server og første
// klient-render, ekte verdi rett etter) uten en useEffect+setState-runde.
export function useWebAuthnStotte(): boolean {
  return useSyncExternalStore(ingenAbonnement, browserSupportsWebAuthn, () => false);
}
