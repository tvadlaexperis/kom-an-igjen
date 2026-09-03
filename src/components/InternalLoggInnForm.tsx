"use client";

import { useActionState, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { startAuthentication } from "@simplewebauthn/browser";
import { bePomMagicLink, bePomInternTilgang, type MagicLinkState, type TilgangState } from "@/app/internal/actions";
import { fullforInnlogging, startInnlogging } from "@/app/internal/passkey/actions";
import { IconFaceId, IconMail } from "@/components/icons";
import { SubmitButton } from "@/components/SubmitButton";
import { useWebAuthnStotte } from "@/lib/useWebAuthnStotte";

const initialMagicLinkState: MagicLinkState = {};
const initialTilgangState: TilgangState = {};

type Seksjon = "epost" | "tilgang" | null;

export function InternalLoggInnForm() {
  const router = useRouter();
  const [state, formAction] = useActionState(bePomMagicLink, initialMagicLinkState);
  const [tilgangState, tilgangAction] = useActionState(bePomInternTilgang, initialTilgangState);
  const [apenSeksjon, setApenSeksjon] = useState<Seksjon>(null);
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

  function veksleSeksjon(seksjon: Exclude<Seksjon, null>) {
    setApenSeksjon((gjeldende) => (gjeldende === seksjon ? null : seksjon));
  }

  return (
    <div className="flex flex-col gap-4">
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

      <div className="rounded-2xl bg-surface p-5">
        {passkeyStottes && (
          <>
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
            <div className="my-4 flex items-center gap-3" aria-hidden="true">
              <div className="h-px flex-1 bg-border" />
              <span className="text-xs font-medium text-foreground/40">eller</span>
              <div className="h-px flex-1 bg-border" />
            </div>
          </>
        )}

        <div className="flex flex-col gap-2">
          {apenSeksjon === "epost" ? (
            <form action={formAction} className="flex flex-col gap-4">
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
          ) : (
            <button
              type="button"
              onClick={() => veksleSeksjon("epost")}
              className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-full font-medium transition-colors active:opacity-80 ${
                passkeyStottes
                  ? "bg-background text-foreground hover:bg-primary-hover/15"
                  : "bg-primary text-primary-foreground hover:bg-primary-hover"
              }`}
            >
              <IconMail className="h-5 w-5" />
              Logg inn med e-post
            </button>
          )}

          {apenSeksjon === "tilgang" ? (
            <div className="rounded-xl bg-background p-4">
              <h2 className="text-sm font-semibold tracking-tight">Be om tilgang</h2>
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
                    autoFocus
                    className="w-full rounded-xl bg-surface px-4 py-3 text-base text-foreground placeholder:text-foreground/40"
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
            </div>
          ) : (
            <button
              type="button"
              onClick={() => veksleSeksjon("tilgang")}
              className="h-10 w-full text-center text-sm font-medium text-foreground/60 transition-colors hover:text-foreground active:text-foreground/80"
            >
              Har du ikke tilgang ennå? Be om tilgang
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
