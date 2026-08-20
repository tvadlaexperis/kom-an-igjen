import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { fornavnFraEpost, hentInternalBrukere } from "@/lib/internalBruker";

describe("fornavnFraEpost", () => {
  it("henter fornavn foran første punktum i lokaldelen", () => {
    expect(fornavnFraEpost("vegard.gunnarson@me.com")).toBe("Vegard");
    expect(fornavnFraEpost("torstein.vadla@gmail.com")).toBe("Torstein");
  });

  it("bruker hele lokaldelen når det ikke finnes noe punktum", () => {
    expect(fornavnFraEpost("gunhild@no.experis.com")).toBe("Gunhild");
  });

  it("normaliserer store bokstaver til kun stor forbokstav", () => {
    expect(fornavnFraEpost("VEGARD.GUNNARSON@me.com")).toBe("Vegard");
  });
});

describe("hentInternalBrukere", () => {
  const opprinneligListe = process.env.INTERNAL_ALLOWLIST_EPOSTER;

  beforeEach(() => {
    delete process.env.INTERNAL_ALLOWLIST_EPOSTER;
  });

  afterEach(() => {
    process.env.INTERNAL_ALLOWLIST_EPOSTER = opprinneligListe;
  });

  it("returnerer tom liste når allowlisten er tom", () => {
    expect(hentInternalBrukere()).toEqual([]);
  });

  it("parser kommaseparert liste til epost + fornavn", () => {
    process.env.INTERNAL_ALLOWLIST_EPOSTER = "vegard.gunnarson@me.com, torstein.vadla@gmail.com";
    expect(hentInternalBrukere()).toEqual([
      { epost: "vegard.gunnarson@me.com", fornavn: "Vegard" },
      { epost: "torstein.vadla@gmail.com", fornavn: "Torstein" },
    ]);
  });
});
