"use client";

import { useActionState, useState } from "react";
import { Button, Dialog, DialogTrigger, Heading, Modal, ModalOverlay } from "react-aria-components";
import { sendAnmeldelse, type SendAnmeldelseState } from "@/app/(app)/anmeldelser/actions";
import { IconCheck, IconClose, IconStar } from "@/components/icons";
import { SubmitButton } from "@/components/SubmitButton";

const initialState: SendAnmeldelseState = {};
const inputClass = "w-full rounded-xl bg-background px-4 py-3 text-base text-foreground placeholder:text-foreground/40";

function StjerneVelger({ verdi, onEndre }: { verdi: number; onEndre: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  const visning = hover || verdi;
  return (
    <div role="radiogroup" aria-label="Antall stjerner" className="flex gap-1.5" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={verdi === n}
          aria-label={`${n} ${n === 1 ? "stjerne" : "stjerner"}`}
          onMouseEnter={() => setHover(n)}
          onFocus={() => setHover(n)}
          onClick={() => onEndre(n)}
          className="rounded-full p-0.5 outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-primary"
        >
          <IconStar className={`h-7 w-7 transition-colors ${n <= visning ? "text-[#FFCC00]" : "text-foreground/15"}`} />
        </button>
      ))}
    </div>
  );
}

function AnmeldelseSkjema({ fornavn }: { fornavn?: string }) {
  const [state, formAction] = useActionState(sendAnmeldelse, initialState);
  const [stjerner, setStjerner] = useState(0);
  const [anbefaler, setAnbefaler] = useState<"ja" | "nei" | null>(null);

  if (state.success) {
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <IconCheck className="h-7 w-7" />
        </div>
        <p className="text-sm font-medium">Takk for tilbakemeldingen!</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-foreground/80">Hvor mange stjerner gir du Kom&acute;an?</p>
        <StjerneVelger verdi={stjerner} onEndre={setStjerner} />
        <input type="hidden" name="stjerner" value={stjerner} />
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-foreground/80">Navn (valgfritt)</span>
        <input
          name="avsender"
          type="text"
          maxLength={60}
          defaultValue={fornavn ?? ""}
          placeholder="Ola Nordmann"
          className={inputClass}
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-foreground/80">Hva syns du?</span>
        <textarea name="tekst" required maxLength={240} rows={3} placeholder="Fortell oss hva du synes…" className={`${inputClass} resize-none`} />
      </label>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-foreground/80">Vil du anbefale Kom&acute;an til en kollega?</p>
        <div className="flex gap-2">
          {(["ja", "nei"] as const).map((valg) => {
            const valgt = anbefaler === valg;
            const positivt = valg === "ja";
            return (
              <button
                key={valg}
                type="button"
                onClick={() => setAnbefaler(valg)}
                aria-pressed={valgt}
                className={`flex h-11 flex-1 items-center justify-center rounded-xl text-sm font-medium capitalize transition-colors ${
                  valgt
                    ? positivt
                      ? "bg-positiv/15 text-positiv"
                      : "bg-negativ/15 text-negativ"
                    : "glass-30 bg-background text-foreground hover:bg-primary-hover/15"
                }`}
              >
                {valg}
              </button>
            );
          })}
        </div>
        <input type="hidden" name="anbefaler" value={anbefaler ?? ""} />
      </div>

      {state.error && <p className="text-sm text-negativ">{state.error}</p>}

      <SubmitButton pendingText="Sender…" disabled={stjerner === 0 || anbefaler === null}>
        Send
      </SubmitButton>
    </form>
  );
}

export function AnmeldelseCta({ navn, className = "" }: { navn?: string; className?: string }) {
  const fornavn = navn?.trim().split(/\s+/)[0];
  return (
    <DialogTrigger>
      <div className={`flex flex-col items-center gap-3 text-center ${className}`}>
        <p className="text-sm font-medium text-foreground/80">Kunne du tenkte deg å dele hva du syns om Kom&acute;an?</p>
        <Button className="glass-30 shrink-0 rounded-full bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground outline-none transition-colors hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-primary">
          Ja, gjerne!
        </Button>
      </div>
      <ModalOverlay
        className="entering:animate-in entering:fade-in exiting:animate-out exiting:fade-out fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center"
        isDismissable
      >
        <Modal className="entering:animate-in entering:slide-in-from-bottom-4 sm:entering:zoom-in-95 exiting:animate-out exiting:slide-out-to-bottom-4 sm:exiting:zoom-out-95 flex max-h-[90vh] w-full max-w-md flex-col rounded-t-2xl bg-surface p-6 sm:rounded-2xl">
          <Dialog className="-mx-2 flex flex-col gap-5 overflow-y-auto px-2 outline-none">
            {({ close }) => (
              <>
                <div className="flex items-start justify-between gap-3">
                  <Heading slot="title" className="text-lg font-semibold tracking-tight">
                    Hva syns du om Kom&acute;an?
                  </Heading>
                  <Button
                    onPress={close}
                    aria-label="Lukk"
                    className="glass-30 shrink-0 rounded-full p-1.5 text-foreground/50 transition-colors hover:bg-primary-hover/15 hover:text-foreground"
                  >
                    <IconClose className="h-5 w-5" />
                  </Button>
                </div>
                <AnmeldelseSkjema fornavn={fornavn} />
              </>
            )}
          </Dialog>
        </Modal>
      </ModalOverlay>
    </DialogTrigger>
  );
}
