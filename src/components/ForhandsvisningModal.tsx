"use client";

import { Button, Dialog, DialogTrigger, Heading, Modal, ModalOverlay } from "react-aria-components";
import { IconClose, IconEye } from "@/components/icons";
import { InvitasjonsInnhold } from "@/components/InvitasjonsInnhold";
import type { Koordinat } from "@/lib/geokoding";
import type { Vaermelding } from "@/lib/vaermelding";

type Del = {
  id: string;
  navn: string;
  tidspunkt: Date;
  sluttTidspunkt: Date | null;
  stedNavn: string | null;
  stedLat: number | null;
  stedLng: number | null;
  matservering: boolean;
  matType: string | null;
};

export function ForhandsvisningModal({
  kortkode,
  arrangement,
  deler,
  koordinat,
  vaer,
}: {
  kortkode: string;
  arrangement: {
    tittel: string;
    tidspunkt: Date;
    sluttTidspunkt: Date | null;
    stedNavn: string;
    infotekst: string | null;
    allergener: string[] | null;
    svarfrist: Date | null;
  };
  deler: Del[];
  koordinat: Koordinat | null;
  vaer: Vaermelding | null;
}) {
  return (
    <DialogTrigger>
      <Button className="glass-30 flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 text-sm font-medium text-foreground/70 outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary">
        <IconEye className="h-4 w-4" />
        Forhåndsvis
      </Button>
      <ModalOverlay
        className="entering:animate-in entering:fade-in exiting:animate-out exiting:fade-out fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center"
        isDismissable
      >
        <Modal className="entering:animate-in entering:slide-in-from-bottom-4 sm:entering:zoom-in-95 exiting:animate-out exiting:slide-out-to-bottom-4 sm:exiting:zoom-out-95 flex max-h-[90vh] w-full max-w-lg flex-col rounded-t-2xl bg-surface p-6 sm:rounded-2xl">
          <Dialog className="flex flex-col gap-4 outline-none overflow-y-auto">
            {({ close }) => (
              <>
                <div className="flex items-start justify-between gap-3">
                  <Heading slot="title" className="text-lg font-semibold tracking-tight">
                    Forhåndsvisning
                  </Heading>
                  <Button
                    onPress={close}
                    aria-label="Lukk"
                    className="glass-30 shrink-0 rounded-full p-1.5 text-foreground/50 transition-colors hover:bg-primary-hover/15 hover:text-foreground"
                  >
                    <IconClose className="h-5 w-5" />
                  </Button>
                </div>
                <div className="flex flex-col gap-6">
                  <InvitasjonsInnhold kortkode={kortkode} arrangement={arrangement} deler={deler} koordinat={koordinat} vaer={vaer} />
                </div>
              </>
            )}
          </Dialog>
        </Modal>
      </ModalOverlay>
    </DialogTrigger>
  );
}
