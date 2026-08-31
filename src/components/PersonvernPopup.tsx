"use client";

import { Button, Dialog, DialogTrigger, Heading, Modal, ModalOverlay } from "react-aria-components";
import { IconClose, IconInfo } from "@/components/icons";

export function PersonvernPopup() {
  return (
    <DialogTrigger>
      <Button className="glass-30 flex items-center gap-1.5 self-start rounded-full px-1 py-1 text-xs font-medium text-foreground/50 outline-none transition-colors hover:text-foreground/70 focus-visible:ring-2 focus-visible:ring-primary">
        <IconInfo className="h-3.5 w-3.5" />
        Om lagring av opplysningene dine
      </Button>
      <ModalOverlay
        className="entering:animate-in entering:fade-in exiting:animate-out exiting:fade-out fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center"
        isDismissable
      >
        <Modal className="entering:animate-in entering:slide-in-from-bottom-4 sm:entering:zoom-in-95 exiting:animate-out exiting:slide-out-to-bottom-4 sm:exiting:zoom-out-95 w-full max-w-sm rounded-t-2xl bg-surface p-6 sm:rounded-2xl">
          <Dialog className="outline-none">
            {({ close }) => (
              <div className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <Heading slot="title" className="text-lg font-semibold tracking-tight">
                    Personvern
                  </Heading>
                  <Button
                    onPress={close}
                    aria-label="Lukk"
                    className="glass-30 shrink-0 rounded-full p-1.5 text-foreground/50 transition-colors hover:bg-primary-hover/15 hover:text-foreground"
                  >
                    <IconClose className="h-5 w-5" />
                  </Button>
                </div>
                <div className="flex flex-col gap-3 text-sm text-foreground/70">
                  <p>
                    Vi lagrer navnet ditt, svarene dine og eventuell kontaktinfo, allergier og
                    kommentar du fyller inn her, slik at arrangøren kan planlegge arrangementet.
                  </p>
                  <p>
                    Opplysningene er ikke bare knyttet til dette arrangementet — de er lagret for
                    fremtidige arrangementer også, så du slipper å registrere deg på nytt neste
                    gang det arrangeres noe.
                  </p>
                  <p>
                    Vil du at opplysningene dine skal slettes, ta kontakt med arrangøren av dette
                    arrangementet.
                  </p>
                </div>
                <Button
                  onPress={close}
                  className="glass-30 mt-1 h-11 w-full rounded-full bg-primary/10 text-sm font-medium text-primary transition-colors hover:bg-primary-hover/15 active:bg-primary-hover/25"
                >
                  Forstått
                </Button>
              </div>
            )}
          </Dialog>
        </Modal>
      </ModalOverlay>
    </DialogTrigger>
  );
}
