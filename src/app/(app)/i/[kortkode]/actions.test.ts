import { beforeEach, describe, expect, it, vi } from "vitest";

// Drizzles select()-kjede er en thenable — samme mønster som
// inviterteRoster.test.ts/chatActions.test.ts sin lagKjede().
function lagKjede(resultat: unknown[]) {
  const kjede = {
    from: () => kjede,
    where: () => kjede,
    limit: () => kjede,
    then: (resolve: (verdi: unknown[]) => void) => resolve(resultat),
  };
  return kjede;
}

const select = vi.fn();

vi.mock("@/db", () => ({
  db: { select: (...args: unknown[]) => select(...args) },
}));

const { sendSvar } = await import("./actions");

function lagFormData(felter: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [navn, verdi] of Object.entries(felter)) formData.set(navn, verdi);
  return formData;
}

describe("sendSvar", () => {
  beforeEach(() => {
    select.mockReset();
  });

  it("avviser innsending når svarfristen er passert", async () => {
    const iGar = new Date(Date.now() - 24 * 60 * 60 * 1000);
    select.mockReturnValueOnce(
      lagKjede([{ id: "arr-1", organisasjonId: "org-1", svarfrist: iGar }]),
    );

    const resultat = await sendSvar(
      "demo1",
      {},
      lagFormData({ personId: "p1", overordnetStatus: "ja" }),
    );

    expect(resultat.error).toBe("Påmeldingsfristen er passert.");
  });

  it("avviser innsending uten valgt navn selv om fristen ikke er nådd ennå", async () => {
    const resultat = await sendSvar("demo1", {}, lagFormData({}));

    expect(resultat.error).toBe("Velg navnet ditt, eller registrer deg som ny gjest.");
    // Skal feile på validering før noe databaseoppslag i det hele tatt gjøres.
    expect(select).not.toHaveBeenCalled();
  });
});
