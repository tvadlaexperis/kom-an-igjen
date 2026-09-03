"use client";

import { useActionState, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { startAuthentication } from "@simplewebauthn/browser";
import { bePomMagicLink, bePomInternTilgang, type MagicLinkState, type TilgangState } from "@/app/internal/actions";
import { fullforInnlogging, startInnlogging } from "@/app/internal/passkey/actions";
import { IconFaceId } from "@/components/icons";
import { SubmitButton } from "@/components/SubmitButton";
import { useWebAuthnStotte } from "@/lib/useWebAuthnStotte";

const initialMagicLinkState: MagicLinkState = {};
const initialTilgangState: TilgangState = {};

export function InternalLoggInnForm() {
  const router = useRouter();
  const [state, formAction] = useActionState(bePomMagicLink, initialMagicLinkState);
  const [tilgangState, tilgangAction] = useActionState(bePomInternTilgang, initialTilgangState);
  const [visTilgangsskjema, setVisTilgangsskjema] = useState(false);
  const passkeyStottes = useWebAuthnStotte();
  const [loggerInn, setLoggerInn] = useState(false);
  const [passkeyFeil, setPasskeyFeil] = useState<string | null>(null);
  const id = useId();
  const tilgangId = useId();

  async function loggInnMedPasskey() {
    setPasskeyFeil(null);
    setLoggerInn(true);
    try {
      const options = await startInnlogging();
      const respons = await startAuthentication({ optionsJSON: options });
      const resultat = await fullforInnlogging(respons);
      if ("feil" in resultat) {
        setPasskeyFeil(resultat.feil);
        return;
      }
      router.push("/internal");
      router.refresh();
    } catch {
      setPasskeyFeil("Kunne ikke logge inn med Face ID/Touch ID. Prøv e-post i stedet.");
    } finally {
      setLoggerInn(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-baseline justify-center gap-1.5">
        <span className="font-wordmark inline-flex items-baseline text-xl font-bold tracking-tight text-primary">
          Kom
          <span
            aria-hidden="true"
            className="mx-[0.05em] inline-block h-[0.4em] w-[0.12em] translate-x-[0.11em] translate-y-[-0.44em] rotate-45 rounded-full bg-primary"
          />
          an
        </span>
        <span className="text-sm font-medium text-foreground/50">Internal</span>
      </div>

      {passkeyStottes && (
        <div className="rounded-2xl bg-surface p-5">
          <button
            type="button"
            onClick={loggInnMedPasskey}
            disabled={loggerInn}
            aria-busy={loggerInn}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80 disabled:opacity-60"
          >
            <IconFaceId className="h-5 w-5" />
            {loggerInn ? "Logger inn…" : "Logg inn med Face ID/Touch ID"}
          </button>
          <div aria-live="polite">
            {passkeyFeil && <p className="mt-3 text-sm font-medium text-red-600 dark:text-red-400">{passkeyFeil}</p>}
          </div>
        </div>
      )}

      <div className="rounded-2xl bg-surface p-5">
        <h1 className="text-lg font-semibold tracking-tight">Logg inn med e-post</h1>
        <p className="mt-1 text-sm text-foreground/60">
          Skriv inn e-posten din, så sender vi en innloggingslenke hvis du har tilgang.
        </p>
        <form action={formAction} className="mt-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-epost`} className="text-sm font-medium text-foreground/80">
              E-post
            </label>
            <input
              id={`${id}-epost`}
              name="epost"
              type="email"
              required
              autoComplete="email"
              autoFocus
              className="w-full rounded-xl bg-background px-4 py-3 text-base text-foreground placeholder:text-foreground/40"
            />
          </div>
          <div aria-live="polite">
            {state.melding && (
              <p className="rounded-xl bg-primary/10 px-4 py-3 text-sm font-medium text-primary">{state.melding}</p>
            )}
          </div>
          <div className="flex justify-end">
            <SubmitButton pendingText="Sender…">Send innloggingslenke</SubmitButton>
          </div>
        </form>
      </div>

      <div className="rounded-2xl bg-surface p-5">
        {visTilgangsskjema ? (
          <>
            <h2 className="text-base font-semibold tracking-tight">Be om tilgang</h2>
            <p className="mt-1 text-sm text-foreground/60">
              Har du ikke tilgang ennå? Legg igjen e-posten din, så tar vi kontakt.
            </p>
            <form action={tilgangAction} className="mt-4 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`${tilgangId}-epost`} className="text-sm font-medium text-foreground/80">
                  E-post
                </label>
                <input
                  id={`${tilgangId}-epost`}
                  name="epost"
                  type="email"
                  required
                  autoComplete="email"
                  className="w-full rounded-xl bg-background px-4 py-3 text-base text-foreground placeholder:text-foreground/40"
                />
              </div>
              <div aria-live="polite">
                {tilgangState.melding && (
                  <p className="rounded-xl bg-primary/10 px-4 py-3 text-sm font-medium text-primary">
                    {tilgangState.melding}
                  </p>
                )}
              </div>
              <div className="flex justify-end">
                <SubmitButton pendingText="Sender…">Send forespørsel</SubmitButton>
              </div>
            </form>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setVisTilgangsskjema(true)}
            className="w-full text-center text-sm font-medium text-foreground/60 transition-colors hover:text-foreground active:text-foreground/80"
          >
            Har du ikke tilgang ennå? Be om tilgang
          </button>
        )}
      </div>
    </div>
  );
}
