"use client";

import { useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Button, Dialog, Heading, Modal, ModalOverlay } from "react-aria-components";
import { IconFaceId } from "@/components/icons";
import { useRegistrerPasskey } from "@/lib/useRegistrerPasskey";
import { useWebAuthnStotte } from "@/lib/useWebAuthnStotte";

const AVVIST_KEY = "koman-internal-passkey-avvist";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function erAvvistSnapshot(): boolean {
  return localStorage.getItem(AVVIST_KEY) === "1";
}
function erAvvistServerSnapshot(): boolean {
  return true;
}

function avvis() {
  localStorage.setItem(AVVIST_KEY, "1");
  window.dispatchEvent(new StorageEvent("storage", { key: AVVIST_KEY }));
}

// Vist én gang rett etter innlogging til en bruker uten registrerte passkeyer —
// dytter dem mot å registrere Face ID/Touch ID/Windows Hello. Takker de nei,
// husker vi det i localStorage (samme mønster som TemaVelger) og maser ikke mer;
// enheter administreres uansett videre på /internal/profil.
export function PasskeyOppfordringModal({ harPasskeys }: { harPasskeys: boolean }) {
  const router = useRouter();
  const stottes = useWebAuthnStotte();
  const avvist = useSyncExternalStore(subscribe, erAvvistSnapshot, erAvvistServerSnapshot);
  const { registrer, laster, feil } = useRegistrerPasskey(() => router.refresh());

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
      <Modal className="entering:animate-in entering:slide-in-from-bottom-4 sm:entering:zoom-in-95 exiting:animate-out exiting:slide-out-to-bottom-4 sm:exiting:zoom-out-95 w-full max-w-sm rounded-t-2xl bg-surface p-6 sm:rounded-2xl">
        <Dialog className="outline-none">
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <IconFaceId className="h-7 w-7" />
            </div>
            <div>
              <Heading slot="title" className="text-lg font-semibold tracking-tight">
                Rask innlogging neste gang?
              </Heading>
              <p className="mt-1.5 text-sm text-foreground/60">
                Registrer denne enheten med Face ID, Touch ID eller Windows Hello, så slipper du å
                vente på en ny e-post neste gang du skal inn.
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
                <IconFaceId className="h-5 w-5" />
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
