"use client";

import { useActionState, useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { startAuthentication } from "@simplewebauthn/browser";
import { bePomOrgMagicLink, type OrgMagicLinkState } from "@/app/(app)/[orgSlug]/actions";
import { fullforInnlogging, startInnlogging } from "@/app/(app)/[orgSlug]/passkey/actions";
import { IconFaceId, IconMail } from "@/components/icons";
import { InfoKnapp } from "@/components/InfoKnapp";
import { Loader } from "@/components/Loader";
import { OrgLoggInnForm } from "@/components/OrgLoggInnForm";
import { SubmitButton } from "@/components/SubmitButton";
import { useWebAuthnStotte } from "@/lib/useWebAuthnStotte";

const initialMagicLinkState: OrgMagicLinkState = {};

// Hvor lenge man ser e-post-skjemaet før adminpassord-fallbacken dukker opp —
// se PASSORD_FALLBACK_MS-kommentaren under.
const PASSORD_FALLBACK_MS = 10_000;

type Seksjon = "epost" | "passord" | null;

// Speiler InternalLoggInnForm.tsx (Task 0-Loader-mønster), men org-scopet:
// biometri/e-post kobler til navngitt personId. Adminpassordet
// (OrgLoggInnForm, urørt) er IKKE et likestilt tredje valg lenger — det er en
// tidsforsinket fallback som først dukker opp etter PASSORD_FALLBACK_MS inni
// e-post-skjemaet, for å speile den faktiske brukerreisen ("prøv e-post
// først — har du ikke fått den etter en stund, spør en admin om passordet").
// Se validated-roaming-falcon.md Del 5 + brukerens oppfølgingstilbakemelding
// 2026-09-07 (i CLAUDE.md sin Decisions-logg).
export function OrgLoggInn({ orgSlug, orgNavn, neste }: { orgSlug: string; orgNavn: string; neste?: string }) {
  const router = useRouter();
  const [state, formAction] = useActionState(bePomOrgMagicLink.bind(null, orgSlug), initialMagicLinkState);
  const [apenSeksjon, setApenSeksjon] = useState<Seksjon>(null);
  const [visPassordFallback, setVisPassordFallback] = useState(false);
  const passkeyStottes = useWebAuthnStotte();
  const [loggerInn, setLoggerInn] = useState(false);
  const [passkeyFeil, setPasskeyFeil] = useState<string | null>(null);
  const id = useId();

  useEffect(() => {
    if (apenSeksjon !== "epost") return;
    const tidtaker = setTimeout(() => setVisPassordFallback(true), PASSORD_FALLBACK_MS);
    return () => clearTimeout(tidtaker);
  }, [apenSeksjon]);

  async function loggInnMedPasskey() {
    setPasskeyFeil(null);
    setLoggerInn(true);
    try {
      const options = await startInnlogging();
      const respons = await startAuthentication({ optionsJSON: options });
      const resultat = await fullforInnlogging(orgSlug, respons);
      if ("feil" in resultat) {
        setPasskeyFeil(resultat.feil);
        setLoggerInn(false);
        return;
      }
      // Naviger mens loggerInn forblir true — komponenten unmountes når den
      // nye siden males, så kortet viser Loader sammenhengende helt til da.
      const mal = neste && neste.startsWith("/") && !neste.startsWith("//") ? neste : `/${orgSlug}`;
      router.push(mal);
      router.refresh();
    } catch {
      setPasskeyFeil("Kunne ikke logge inn med biometri. Prøv e-post eller adminpassord i stedet.");
      setLoggerInn(false);
    }
  }

  function veksleSeksjon(seksjon: Exclude<Seksjon, null>) {
    setApenSeksjon((gjeldende) => (gjeldende === seksjon ? null : seksjon));
  }

  return (
    <div className="rounded-2xl bg-surface p-5">
      {loggerInn && !passkeyFeil ? (
        <div className="flex min-h-52 items-center justify-center">
          <Loader label="Logger inn" />
        </div>
      ) : (
        <>
          <div className="flex items-center gap-1.5">
            <h1 className="text-lg font-semibold tracking-tight">{orgNavn}</h1>
            <InfoKnapp tittel="Slik fungerer innlogging">
              <p>
                Første gang logger du inn med e-post — vi sender deg en innloggingslenke, ingen
                passord å huske. Da får du også tilbud om å registrere Face ID/Touch ID for
                raskere innlogging neste gang.
              </p>
              <p className="mt-2">
                Får du ikke e-posten, kan du logge inn med adminpassordet i stedet — spør en
                admin om det. Mangler du e-postadresse i medlemslisten, be en admin legge den
                inn.
              </p>
            </InfoKnapp>
          </div>

          {passkeyStottes && (
            <>
              <button
                type="button"
                onClick={loggInnMedPasskey}
                disabled={loggerInn}
                aria-busy={loggerInn}
                className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80 disabled:opacity-60"
              >
                <IconFaceId className="h-5 w-5" />
                Logg inn med biometri
              </button>
              <div aria-live="polite">
                {passkeyFeil && (
                  <p className="mt-3 text-sm font-medium text-red-600 dark:text-red-400">{passkeyFeil}</p>
                )}
              </div>
              <div className="my-4 flex items-center gap-3" aria-hidden="true">
                <div className="h-px flex-1 bg-border" />
                <span className="text-xs font-medium text-foreground/40">eller</span>
                <div className="h-px flex-1 bg-border" />
              </div>
            </>
          )}

          <div className={`flex flex-col gap-2 ${passkeyStottes ? "" : "mt-5"}`}>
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
                    <p className="rounded-xl bg-primary/10 px-4 py-3 text-sm font-medium text-primary">
                      {state.melding}
                    </p>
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

            {apenSeksjon === "passord" ? (
              <div className="rounded-xl bg-background p-1">
                <OrgLoggInnForm orgSlug={orgSlug} orgNavn={orgNavn} neste={neste} />
              </div>
            ) : (
              apenSeksjon === "epost" &&
              visPassordFallback && (
                <button
                  type="button"
                  onClick={() => veksleSeksjon("passord")}
                  className="h-10 w-full text-center text-sm font-medium text-foreground/60 transition-colors hover:text-foreground active:text-foreground/80"
                >
                  Har du ikke fått e-posten? Logg inn med adminpassord
                </button>
              )
            )}
          </div>
        </>
      )}
    </div>
  );
}
