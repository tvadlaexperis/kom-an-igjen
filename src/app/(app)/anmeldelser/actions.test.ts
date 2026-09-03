import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Drizzles select()-kjede er en thenable — imiterer nok av
// .from()/.where()/.orderBy()/.limit()-API-et til at rate-limit-sjekken i
// sendAnmeldelse kan kjøre uendret. Samme mønster som chatActions.test.ts.
function lagKjede(resultat: unknown[]) {
  const kjede = {
    from: () => kjede,
    where: () => kjede,
    orderBy: () => kjede,
    limit: () => kjede,
    then: (resolve: (verdi: unknown[]) => void) => resolve(resultat),
  };
  return kjede;
}

const select = vi.fn();
const insert = vi.fn();
let ip = "203.0.113.1";

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => ({ get: () => ip })),
}));

vi.mock("@/db", () => ({
  db: {
    select: (...args: unknown[]) => select(...args),
    insert: (...args: unknown[]) => insert(...args),
  },
}));

const { sendAnmeldelse } = await import("./actions");

function lagFormData(felter: Record<string, string>) {
  const formData = new FormData();
  for (const [nokkel, verdi] of Object.entries(felter)) {
    formData.set(nokkel, verdi);
  }
  return formData;
}

describe("sendAnmeldelse", () => {
  const gyldigeFelter = { stjerner: "5", avsender: "Vegard", tekst: "Skikkelig bra app!", anbefaler: "ja" };

  beforeEach(() => {
    select.mockReset();
    insert.mockReset();
    ip = "203.0.113.1";
    select.mockReturnValue(lagKjede([]));
    insert.mockReturnValue({ values: vi.fn().mockResolvedValue(undefined) });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("lagrer en gyldig anmeldelse", async () => {
    const resultat = await sendAnmeldelse({}, lagFormData(gyldigeFelter));

    expect(resultat).toEqual({ success: true });
    expect(insert).toHaveBeenCalledTimes(1);
    const settInnVerdier = (insert.mock.results[0].value.values as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(settInnVerdier).toMatchObject({
      stjerner: 5,
      avsender: "Vegard",
      tekst: "Skikkelig bra app!",
      anbefaler: true,
      ip: "203.0.113.1",
    });
  });

  it("avviser innsending uten valgte stjerner", async () => {
    const resultat = await sendAnmeldelse({}, lagFormData({ ...gyldigeFelter, stjerner: "0" }));

    expect(resultat.error).toMatch(/stjerner/i);
    expect(insert).not.toHaveBeenCalled();
  });

  it("avviser innsending uten anmeldelsestekst", async () => {
    const resultat = await sendAnmeldelse({}, lagFormData({ ...gyldigeFelter, tekst: "  " }));

    expect(resultat.error).toMatch(/anmeldelse/i);
    expect(insert).not.toHaveBeenCalled();
  });

  it("avviser innsending uten et anbefaler-svar", async () => {
    const resultat = await sendAnmeldelse({}, lagFormData({ ...gyldigeFelter, anbefaler: "" }));

    expect(resultat.error).toMatch(/anbefale/i);
    expect(insert).not.toHaveBeenCalled();
  });

  it("blokkerer et nytt forsøk fra samme IP innen 60 sekunder", async () => {
    select.mockReturnValue(lagKjede([{ id: "eksisterende-anmeldelse" }]));

    const resultat = await sendAnmeldelse({}, lagFormData(gyldigeFelter));

    expect(resultat.error).toMatch(/vent litt/i);
    expect(insert).not.toHaveBeenCalled();
  });

  it("returnerer en brukervisning-feilmelding uten å kaste hvis innsettingen feiler", async () => {
    insert.mockReturnValue({ values: vi.fn().mockRejectedValue(new Error("db er nede")) });

    const resultat = await sendAnmeldelse({}, lagFormData(gyldigeFelter));

    expect(resultat.error).toMatch(/prøv igjen/i);
  });
});
