import type {
  PublicKeyCredentialCreationOptionsJSON,
  RegistrationResponseJSON,
} from "@simplewebauthn/server";

// Delte typer for de to passkey-registrerings-flytene (internal/passkey/actions.ts
// og org/passkey/actions.ts) — lar useRegistrerPasskey/LeggTilPasskeyKnapp/
// PasskeyOppfordringModal ta imot hvilket sett server actions som helst med
// denne formen, i stedet for å hardkode /internal sine. Begge actions-modulene
// har identisk shape (org-varianten er en nær-kopi), så strukturell typing
// holder uten at de trenger å importere disse typene selv.
export type PasskeyEnhet = {
  id: string;
  enhetNavn: string | null;
  opprettet: Date;
  sistBrukt: Date | null;
};

export type PasskeyRegistreringActions = {
  startRegistrering: () => Promise<PublicKeyCredentialCreationOptionsJSON | { feil: string }>;
  fullforRegistrering: (response: RegistrationResponseJSON) => Promise<{ ok: true } | { feil: string }>;
};

export type PasskeyFjernAction = (id: string) => Promise<{ ok: true } | { feil: string }>;
