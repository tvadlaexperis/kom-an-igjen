import { describe, expect, it, vi } from "vitest";

// Drizzles select()-kjede er en thenable — samme mønster som
// chatActions.test.ts sin lagKjede(), utvidet med innerJoin() siden
// hentInvitertRoster sin gruppe-avgrensede gren bruker den.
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
const selectDistinct = vi.fn();

vi.mock("@/db", () => ({
  db: {
    select: (...args: unknown[]) => select(...args),
    selectDistinct: (...args: unknown[]) => selectDistinct(...args),
  },
}));

const { hentInvitertRoster } = await import("./inviterteRoster");

describe("hentInvitertRoster", () => {
  it("returnerer hele org-rosteret når arrangementet ikke har noen gruppeavgrensning", async () => {
    const helRoster = [
      { id: "p1", navn: "Torstein" },
      { id: "p2", navn: "Gunhild" },
    ];
    select.mockReset();
    select
      .mockReturnValueOnce(lagKjede([])) // arrangement_grupper-oppslaget: ingen rader
      .mockReturnValueOnce(lagKjede([])) // arrangement_unntak: ingen fjernet
      .mockReturnValueOnce(lagKjede(helRoster)); // hele org-rosteret

    const resultat = await hentInvitertRoster("arr-1", "org-1");

    expect(resultat).toEqual(helRoster);
  });

  it("returnerer kun personer i de valgte gruppene, uten duplikater ved medlemskap i flere grupper", async () => {
    const filtrertRoster = [
      { id: "p3", navn: "An" },
      { id: "p4", navn: "Maxwell" },
    ];
    select.mockReset();
    selectDistinct.mockReset();
    select
      .mockReturnValueOnce(
        lagKjede([
          { gruppeId: "g-academy" },
          { gruppeId: "g-senior" },
        ]),
      )
      .mockReturnValueOnce(lagKjede([]));
    selectDistinct.mockReturnValueOnce(lagKjede(filtrertRoster));

    const resultat = await hentInvitertRoster("arr-2", "org-1");

    expect(resultat).toEqual(filtrertRoster);
    expect(resultat).toHaveLength(2);
  });

  it("utelater personer arrangøren har krysset bort", async () => {
    select.mockReset();
    selectDistinct.mockReset();
    select
      .mockReturnValueOnce(lagKjede([{ gruppeId: "g-lunsj" }]))
      .mockReturnValueOnce(lagKjede([{ personId: "p4" }]));
    selectDistinct.mockReturnValueOnce(
      lagKjede([
        { id: "p3", navn: "An" },
        { id: "p4", navn: "Steinar" },
      ]),
    );

    const resultat = await hentInvitertRoster("arr-3", "org-1");

    expect(resultat).toEqual([{ id: "p3", navn: "An" }]);
  });
});
