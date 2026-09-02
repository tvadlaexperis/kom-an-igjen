import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Drizzles select()-kjede er en thenable — samme mønster som
// inviterteRoster.test.ts/chatActions.test.ts sin lagKjede(), utvidet med
// innerJoin() siden sendPaminnelse sin spørring bruker den.
function lagKjede(resultat: unknown[]) {
  const kjede = {
    from: () => kjede,
    where: () => kjede,
    innerJoin: () => kjede,
    then: (resolve: (verdi: unknown[]) => void) => resolve(resultat),
  };
  return kjede;
}

const select = vi.fn();
const update = vi.fn();
const settOppdatering = vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) });

vi.mock("@/db", () => ({
  db: {
    select: (...args: unknown[]) => select(...args),
    update: (...args: unknown[]) => update(...args),
  },
}));

const hentInvitertRoster = vi.fn();
vi.mock("@/lib/inviterteRoster", () => ({
  hentInvitertRoster: (...args: unknown[]) => hentInvitertRoster(...args),
}));

const hentKoordinat = vi.fn();
vi.mock("@/lib/geokodingServer", () => ({
  hentKoordinat: (...args: unknown[]) => hentKoordinat(...args),
}));

const hentVaermelding = vi.fn();
vi.mock("@/lib/vaermelding", () => ({
  hentVaermelding: (...args: unknown[]) => hentVaermelding(...args),
}));

const sendEpost = vi.fn();
vi.mock("@/lib/epost", () => ({
  sendEpost: (...args: unknown[]) => sendEpost(...args),
}));

const loggHendelse = vi.fn();
vi.mock("@/lib/helsesjekk", () => ({
  loggHendelse: (...args: unknown[]) => loggHendelse(...args),
}));

vi.mock("@/lib/personToken", () => ({
  lagPersonToken: (personId: string) => `token-${personId}`,
}));

vi.mock("@/lib/invitasjonstekst", () => ({
  lagPurremailEpost: vi.fn().mockReturnValue({ emne: "Har vi hørt fra deg?", tekst: "t", html: "h" }),
  lagPaminnelseEpost: vi.fn().mockReturnValue({ emne: "Vi sees i morgen!", tekst: "t", html: "h" }),
}));

vi.mock("next/headers", () => ({
  headers: vi.fn().mockResolvedValue({ get: () => "koman.no" }),
}));

const { GET } = await import("./route");

function iMorgenOslo(): Date {
  const naa = new Date();
  return new Date(naa.getTime() + 24 * 60 * 60 * 1000);
}

function lagForespørsel(secret: string): Request {
  return new Request("https://koman.no/api/cron/daglige-eposter", {
    headers: { authorization: `Bearer ${secret}` },
  });
}

describe("GET /api/cron/daglige-eposter", () => {
  const opprinneligSecret = process.env.CRON_SECRET;

  beforeEach(() => {
    process.env.CRON_SECRET = "test-secret";
    select.mockReset();
    update.mockReset();
    update.mockReturnValue({ set: settOppdatering });
    hentInvitertRoster.mockReset();
    hentKoordinat.mockReset();
    hentVaermelding.mockReset();
    sendEpost.mockReset().mockResolvedValue({ ok: true });
    loggHendelse.mockReset();
  });

  afterEach(() => {
    process.env.CRON_SECRET = opprinneligSecret;
    vi.restoreAllMocks();
  });

  it("avviser kall uten riktig CRON_SECRET", async () => {
    const respons = await GET(lagForespørsel("feil-hemmelighet"));
    expect(respons.status).toBe(401);
    expect(select).not.toHaveBeenCalled();
  });

  it("sender purremail kun til inviterte som ikke har svart ennå", async () => {
    const arrangement = {
      id: "arr-1",
      organisasjonId: "org-1",
      kortkode: "demo1",
      tittel: "Skalldyrsfest",
      tidspunkt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // langt frem, trigger ikke påminnelse
      sluttTidspunkt: null,
      svarfrist: iMorgenOslo(),
      purremailSendt: null,
      paminnelseSendt: null,
      sporOmKjoring: false,
      stedNavn: "Storingavika",
    };

    select
      .mockReturnValueOnce(lagKjede([arrangement])) // kommendeArrangementer
      .mockReturnValueOnce(lagKjede([{ personId: "p1" }])); // allerede besvart

    hentInvitertRoster.mockResolvedValueOnce([
      { id: "p1", navn: "Alt Besvart", epost: "alt@example.com", verified: true },
      { id: "p2", navn: "Mangler Svar", epost: "mangler@example.com", verified: true },
      { id: "p3", navn: "Ingen Epost", epost: null, verified: true },
      { id: "p4", navn: "Uverifisert", epost: "u@example.com", verified: false },
    ]);

    const respons = await GET(lagForespørsel("test-secret"));
    const json = await respons.json();

    expect(json.purremailTall).toBe(1);
    expect(sendEpost).toHaveBeenCalledTimes(1);
    expect(sendEpost).toHaveBeenCalledWith(expect.objectContaining({ til: "mangler@example.com" }));
    expect(update).toHaveBeenCalledWith(expect.anything());
    expect(settOppdatering).toHaveBeenCalledWith(expect.objectContaining({ purremailSendt: expect.any(Date) }));
  });

  it("sender påminnelse kun til verifiserte 'ja'-svar med registrert e-post", async () => {
    const arrangement = {
      id: "arr-2",
      organisasjonId: "org-1",
      kortkode: "demo2",
      tittel: "Innedag",
      tidspunkt: iMorgenOslo(),
      sluttTidspunkt: null,
      svarfrist: null,
      purremailSendt: null,
      paminnelseSendt: null,
      sporOmKjoring: false,
      stedNavn: "Kontoret",
    };

    select
      .mockReturnValueOnce(lagKjede([arrangement])) // kommendeArrangementer
      .mockReturnValueOnce(
        lagKjede([
          { navn: "Kommer", epost: "kommer@example.com", verified: true, kjoring: null, kjoringPlasser: null },
          { navn: "Ingen Epost", epost: null, verified: true, kjoring: null, kjoringPlasser: null },
          { navn: "Uverifisert", epost: "u@example.com", verified: false, kjoring: null, kjoringPlasser: null },
        ]),
      ); // "ja"-svar joint med personer

    hentKoordinat.mockResolvedValueOnce(null);

    const respons = await GET(lagForespørsel("test-secret"));
    const json = await respons.json();

    expect(json.paminnelseTall).toBe(1);
    expect(sendEpost).toHaveBeenCalledTimes(1);
    expect(sendEpost).toHaveBeenCalledWith(expect.objectContaining({ til: "kommer@example.com" }));
    expect(settOppdatering).toHaveBeenCalledWith(expect.objectContaining({ paminnelseSendt: expect.any(Date) }));
  });

  it("stopper ikke resten av jobben om ett arrangement feiler", async () => {
    const feilendeArrangement = {
      id: "arr-3",
      organisasjonId: "org-1",
      kortkode: "feil",
      tittel: "Feilende arrangement",
      tidspunkt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      sluttTidspunkt: null,
      svarfrist: iMorgenOslo(),
      purremailSendt: null,
      paminnelseSendt: null,
      sporOmKjoring: false,
      stedNavn: "Ukjent",
    };

    select.mockReturnValueOnce(lagKjede([feilendeArrangement])).mockImplementationOnce(() => {
      throw new Error("db er nede");
    });

    const respons = await GET(lagForespørsel("test-secret"));
    const json = await respons.json();

    expect(respons.status).toBe(200);
    expect(json.purremailTall).toBe(0);
    expect(loggHendelse).toHaveBeenCalledWith("epost", expect.any(String), { arrangementId: "arr-3" });
  });
});
