import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  headers: vi.fn().mockResolvedValue({
    get: (key: string) => (key === "host" ? "koman.no" : key === "user-agent" ? "test-agent" : null),
  }),
}));

vi.mock("@/lib/internalPasskeyChallenge", () => ({
  settUtfordring: vi.fn(),
  lesOgSlettUtfordring: vi.fn().mockResolvedValue("fake-challenge"),
}));

const hentOrgPersonFraSesjon = vi.fn();
const settOrgSesjon = vi.fn();
vi.mock("@/lib/orgSesjon", () => ({
  hentOrgPersonFraSesjon: (...args: unknown[]) => hentOrgPersonFraSesjon(...args),
  settOrgSesjon: (...args: unknown[]) => settOrgSesjon(...args),
}));

// WebAuthn-verifiseringen mockes til alltid å "lykkes" — testen skal bevise at
// harNavngittInnloggingsTilgang()-resjekken alene stopper en avvist bruker,
// uavhengig av om selve kryptobeviset ville gått gjennom.
vi.mock("@simplewebauthn/server", () => ({
  generateRegistrationOptions: vi.fn(),
  verifyRegistrationResponse: vi.fn(),
  generateAuthenticationOptions: vi.fn(),
  verifyAuthenticationResponse: vi.fn().mockResolvedValue({
    verified: true,
    authenticationInfo: { newCounter: 5 },
  }),
}));

// Drizzles select()/update()-kjeder er thenables — samme stubbmønster som
// internal/passkey/actions.test.ts.
function lagSelectKjede(resultat: unknown[]) {
  const kjede = {
    from: () => kjede,
    where: () => kjede,
    limit: () => kjede,
    then: (resolve: (v: unknown[]) => void) => resolve(resultat),
  };
  return kjede;
}

function lagUpdateKjede() {
  const kjede = { set: () => kjede, where: () => Promise.resolve() };
  return kjede;
}

const select = vi.fn();
const update = vi.fn();
vi.mock("@/db", () => ({
  db: {
    select: (...args: unknown[]) => select(...args),
    update: (...args: unknown[]) => update(...args),
  },
}));

const { fullforInnlogging, startRegistrering } = await import("./actions");

const FAKE_PASSKEY_ROW = {
  id: "pk-1",
  personId: "person-1",
  organisasjonId: "org-1",
  credentialId: "cred-1",
  publicKey: Buffer.from("test-public-key").toString("base64url"),
  counter: 3,
};

const FAKE_ORG = { id: "org-1", slug: "acme", navn: "Acme AS" };

describe("fullforInnlogging — re-sjekker tilgang ved hvert login", () => {
  beforeEach(() => {
    select.mockReset();
    update.mockReset();
    settOrgSesjon.mockReset();
    update.mockReturnValue(lagUpdateKjede());
  });

  it("avviser når personraden er borte", async () => {
    select
      .mockReturnValueOnce(lagSelectKjede([FAKE_PASSKEY_ROW]))
      .mockReturnValueOnce(lagSelectKjede([FAKE_ORG]))
      .mockReturnValueOnce(lagSelectKjede([]));

    const resultat = await fullforInnlogging("acme", { id: "cred-1" } as never);

    expect(resultat).toEqual({ feil: "Ikke tilgang." });
    expect(settOrgSesjon).not.toHaveBeenCalled();
  });

  it("avviser når personens organisasjonId ikke lenger matcher", async () => {
    select
      .mockReturnValueOnce(lagSelectKjede([FAKE_PASSKEY_ROW]))
      .mockReturnValueOnce(lagSelectKjede([FAKE_ORG]))
      .mockReturnValueOnce(lagSelectKjede([{ organisasjonId: "org-2", epost: "vegard@no.experis.com" }]));

    const resultat = await fullforInnlogging("acme", { id: "cred-1" } as never);

    expect(resultat).toEqual({ feil: "Ikke tilgang." });
    expect(settOrgSesjon).not.toHaveBeenCalled();
  });

  it("avviser når e-posten er nullstilt", async () => {
    select
      .mockReturnValueOnce(lagSelectKjede([FAKE_PASSKEY_ROW]))
      .mockReturnValueOnce(lagSelectKjede([FAKE_ORG]))
      .mockReturnValueOnce(lagSelectKjede([{ organisasjonId: "org-1", epost: null }]));

    const resultat = await fullforInnlogging("acme", { id: "cred-1" } as never);

    expect(resultat).toEqual({ feil: "Ikke tilgang." });
    expect(settOrgSesjon).not.toHaveBeenCalled();
  });

  it("slipper gjennom en credential med tilgang som fortsatt består", async () => {
    select
      .mockReturnValueOnce(lagSelectKjede([FAKE_PASSKEY_ROW]))
      .mockReturnValueOnce(lagSelectKjede([FAKE_ORG]))
      .mockReturnValueOnce(lagSelectKjede([{ organisasjonId: "org-1", epost: "vegard@no.experis.com" }]));

    const resultat = await fullforInnlogging("acme", { id: "cred-1" } as never);

    expect(resultat).toEqual({ ok: true });
    expect(settOrgSesjon).toHaveBeenCalledWith("org-1", "person-1");
  });
});

describe("startRegistrering — aldri biometri på en passord-økt", () => {
  beforeEach(() => {
    select.mockReset();
    hentOrgPersonFraSesjon.mockReset();
  });

  it("returnerer {feil} når økten mangler personId (passord-innlogging)", async () => {
    hentOrgPersonFraSesjon.mockResolvedValue(null);

    const resultat = await startRegistrering();

    expect(resultat).toEqual({ feil: "Logg inn med navn for å registrere biometri på denne enheten." });
    expect(select).not.toHaveBeenCalled();
  });
});
