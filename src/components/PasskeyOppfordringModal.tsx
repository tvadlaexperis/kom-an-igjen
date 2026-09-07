"use client";

import { useCallback, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Button, Dialog, Heading, Modal, ModalOverlay } from "react-aria-components";
import { IconFingerprint } from "@/components/icons";
import type { PasskeyRegistreringActions } from "@/lib/passkeyTyper";
import { useRegistrerPasskey } from "@/lib/useRegistrerPasskey";
import { useWebAuthnStotte } from "@/lib/useWebAuthnStotte";

const STANDARD_AVVIST_KEY = "koman-internal-passkey-avvist";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function erAvvistServerSnapshot(): boolean {
  return true;
}

// Vist én gang rett etter innlogging til en bruker uten registrerte passkeyer —
// dytter dem mot å registrere biometrisk pålogging. Takker de nei,
// husker vi det i localStorage (samme mønster som TemaVelger) og maser ikke mer;
// enheter administreres uansett videre på egen profilside. `avvistKey` er
// parameterisert slik at /internal og org-dashbordet holder sin egen,
// uavhengige avvisning — ellers ville "Ikke nå" på den ene siden feilaktig
// dempet oppfordringen på den andre.
export function PasskeyOppfordringModal({
  harPasskeys,
  actions,
  avvistKey = STANDARD_AVVIST_KEY,
}: {
  harPasskeys: boolean;
  actions: PasskeyRegistreringActions;
  avvistKey?: string;
}) {
  const router = useRouter();
  const stottes = useWebAuthnStotte();
  const erAvvistSnapshot = useCallback(() => localStorage.getItem(avvistKey) === "1", [avvistKey]);
  const avvist = useSyncExternalStore(subscribe, erAvvistSnapshot, erAvvistServerSnapshot);
  const avvis = useCallback(() => {
    localStorage.setItem(avvistKey, "1");
    window.dispatchEvent(new StorageEvent("storage", { key: avvistKey }));
  }, [avvistKey]);
  const { registrer, laster, feil } = useRegistrerPasskey(actions, () => router.refresh());

  const apen = stottes && !harPasskeys && !avvist;

  return (
    <ModalOverlay
      isOpen={apen}
      onOpenChange={(open) => {
        if (!open) avvis();
      }}
      isDismissable
      className="entering:animate-in entering:fade-in exiting:animate-out exiting:fade-out fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center"
    >
      {/* outline-none her, i motsetning til appens andre Modal-er (Anmeldelser/Forhandsvisning/
          Rediger/Personvern): de åpnes alle via et manuelt DialogTrigger-klikk, som undertrykker
          :focus-visible på den påfølgende auto-fokuseringen. Denne modalen åpner seg selv ved
          innlogging uten noe forutgående museklikk — da regner nettleseren initial-fokuset som
          tastatur-lignende, og den globale :focus-visible-ringen (globals.css) havnet rett på
          selve Modal-kortets kant, med p-6-paddingen som eneste (for knappe) luft til innholdet.
          Knappene inni beholder sin egen ring ved faktisk Tab-navigering. */}
      <Modal className="entering:animate-in entering:slide-in-from-bottom-4 sm:entering:zoom-in-95 exiting:animate-out exiting:slide-out-to-bottom-4 sm:exiting:zoom-out-95 w-full max-w-sm rounded-t-2xl bg-surface p-6 outline-none sm:rounded-2xl">
        <Dialog className="outline-none">
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <IconFingerprint className="h-7 w-7" />
            </div>
            <div>
              <Heading slot="title" className="text-lg font-semibold tracking-tight">
                Rask innlogging neste gang?
              </Heading>
              <p className="mt-1.5 text-sm text-foreground/60">
                Registrer denne enheten med biometri, så slipper du å vente på en ny e-post neste
                gang du skal inn.
              </p>
            </div>
            <div aria-live="polite" className="w-full">
              {feil && <p className="text-sm font-medium text-red-600 dark:text-red-400">{feil}</p>}
            </div>
            <div className="flex w-full flex-col gap-2">
              <Button
                onPress={registrer}
                isDisabled={laster}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80 disabled:opacity-60"
              >
                <IconFingerprint className="h-5 w-5" />
                {laster ? "Registrerer…" : "Registrer enheten"}
              </Button>
              <Button
                onPress={avvis}
                className="h-11 w-full rounded-full text-sm font-medium text-foreground/60 transition-colors hover:text-foreground active:text-foreground/80"
              >
                Ikke nå
              </Button>
            </div>
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
