"use client";

import { Button, Dialog, DialogTrigger, Heading, Modal, ModalOverlay } from "react-aria-components";
import { IconClose, IconStar } from "@/components/icons";

type Anmeldelse = {
  sitat: string;
  navn: string;
  stjerner: number;
};

function Stjerner({ antall, storrelse = "h-3.5 w-3.5" }: { antall: number; storrelse?: string }) {
  return (
    <div className="flex gap-0.5" aria-hidden="true">
      {Array.from({ length: 5 }).map((_, i) => (
        <IconStar key={i} className={`${storrelse} ${i < antall ? "text-[#FFCC00]" : "text-foreground/15"}`} />
      ))}
    </div>
  );
}

function FordelingRad({ stjerner, antall, maksAntall }: { stjerner: number; antall: number; maksAntall: number }) {
  const bredde = maksAntall === 0 ? 0 : Math.round((antall / maksAntall) * 100);
  return (
    <div className="flex items-center gap-3">
      <span className="w-4 shrink-0 text-right text-xs font-medium text-foreground/60">{stjerner}</span>
      <IconStar className="h-3 w-3 shrink-0 text-[#FFCC00]" />
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-background">
        <div className="h-full rounded-full bg-[#FFCC00]" style={{ width: `${bredde}%` }} />
      </div>
      <span className="w-4 shrink-0 text-xs text-foreground/50">{antall}</span>
    </div>
  );
}

export function AnmeldelserModal({ anmeldelser }: { anmeldelser: Anmeldelse[] }) {
  if (anmeldelser.length === 0) return null;

  const snitt = anmeldelser.reduce((sum, a) => sum + a.stjerner, 0) / anmeldelser.length;
  const fordeling = [5, 4, 3, 2, 1].map((stjerner) => ({
    stjerner,
    antall: anmeldelser.filter((a) => a.stjerner === stjerner).length,
  }));
  const maksAntall = Math.max(...fordeling.map((f) => f.antall));

  return (
    <DialogTrigger>
      <Button className="text-xs font-medium text-foreground/40 underline underline-offset-2 outline-none transition-colors hover:text-foreground/70 focus-visible:ring-2 focus-visible:ring-primary">
        Vis alle anmeldelser
      </Button>
      <ModalOverlay
        className="entering:animate-in entering:fade-in exiting:animate-out exiting:fade-out fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center"
        isDismissable
      >
        <Modal className="entering:animate-in entering:slide-in-from-bottom-4 sm:entering:zoom-in-95 exiting:animate-out exiting:slide-out-to-bottom-4 sm:exiting:zoom-out-95 flex max-h-[85vh] w-full max-w-md flex-col rounded-t-2xl bg-surface p-6 sm:rounded-2xl">
          <Dialog className="flex min-h-0 flex-1 flex-col gap-5 outline-none">
            {({ close }) => (
              <>
                <div className="flex items-start justify-between gap-3">
                  <Heading slot="title" className="text-lg font-semibold tracking-tight">
                    Anmeldelser av Kom&acute;an
                  </Heading>
                  <Button
                    onPress={close}
                    aria-label="Lukk"
                    className="glass-30 shrink-0 rounded-full p-1.5 text-foreground/50 transition-colors hover:bg-primary-hover/15 hover:text-foreground"
                  >
                    <IconClose className="h-5 w-5" />
                  </Button>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-2xl font-semibold tracking-tight">{snitt.toFixed(1)}</span>
                  <div className="flex flex-col gap-0.5">
                    <Stjerner antall={Math.round(snitt)} />
                    <span className="text-xs text-foreground/50">
                      {anmeldelser.length} {anmeldelser.length === 1 ? "anmeldelse" : "anmeldelser"}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  {fordeling.map((f) => (
                    <FordelingRad key={f.stjerner} stjerner={f.stjerner} antall={f.antall} maksAntall={maksAntall} />
                  ))}
                </div>

                <div className="-mx-2 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-2">
                  {anmeldelser.map((a, i) => (
                    <div key={i} className="flex flex-col gap-1.5 rounded-2xl bg-background p-3.5">
                      <Stjerner antall={a.stjerner} />
                      <blockquote className="text-sm leading-snug text-foreground/80">
                        &ldquo;{a.sitat}&rdquo;
                      </blockquote>
                      <span className="text-xs font-medium text-foreground/50">{a.navn}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </Dialog>
        </Modal>
      </ModalOverlay>
    </DialogTrigger>
  );
}
