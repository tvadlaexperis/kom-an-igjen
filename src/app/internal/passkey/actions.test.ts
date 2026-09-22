import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  headers: vi.fn().mockResolvedValue({
    get: (key: string) => (key === "host" ? "internal.koman.no" : null),
  }),
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

vi.mock("@/lib/internalPasskeyChallenge", () => ({
  settUtfordring: vi.fn(),
  lesOgSlettUtfordring: vi.fn().mockResolvedValue("fake-challenge"),
}));

const settInternalSesjon = vi.fn();
vi.mock("@/lib/internalSesjon", () => ({
  hentInternalEpost: vi.fn(),
  settInternalSesjon: (...args: unknown[]) => settInternalSesjon(...args),
}));

// WebAuthn-verifiseringen mockes til alltid å "lykkes" — testen skal bevise at
// erTillattEpost()-resjekken alene stopper en avvist bruker, uavhengig av om
// selve kryptobeviset ville gått gjennom.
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
// chatActions.test.ts.
function lagSelectKjede(resultat: unknown[]) {
  const kjede = {
    from: () => kjede,
    where: () => kjede,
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

const { fullforInnlogging } = await import("./actions");

const FAKE_ROW = {
  id: "pk-1",
  credentialId: "cred-1",
  publicKey: Buffer.from("test-public-key").toString("base64url"),
  counter: 3,
};

describe("fullforInnlogging — re-sjekker tilgang ved hvert login", () => {
  const opprinneligListe = process.env.INTERNAL_ALLOWLIST_EPOSTER;

  beforeEach(() => {
    select.mockReset();
    update.mockReset();
    settInternalSesjon.mockReset();
    update.mockReturnValue(lagUpdateKjede());
    delete process.env.INTERNAL_ALLOWLIST_EPOSTER;
  });

  afterEach(() => {
    process.env.INTERNAL_ALLOWLIST_EPOSTER = opprinneligListe;
  });

  it("avviser en credential hvis eposten ikke lenger består erTillattEpost(), selv om WebAuthn-verifiseringen ville gått gjennom", async () => {
    select.mockReturnValueOnce(lagSelectKjede([{ ...FAKE_ROW, epost: "forhenvarende@gmail.com" }]));

    const resultat = await fullforInnlogging({ id: "cred-1" } as never);

    expect(resultat).toEqual({ feil: "Ikke tilgang." });
    expect(settInternalSesjon).not.toHaveBeenCalled();
  });

  it("slipper gjennom en credential med epost som fortsatt består erTillattEpost()", async () => {
    select.mockReturnValueOnce(lagSelectKjede([{ ...FAKE_ROW, epost: "vegard@no.experis.com" }]));

    const resultat = await fullforInnlogging({ id: "cred-1" } as never);

    expect(resultat).toEqual({ ok: true });
    expect(settInternalSesjon).toHaveBeenCalledWith("vegard@no.experis.com");
  });
});
