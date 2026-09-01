import { describe, expect, it } from "vitest";
import { epostHarUvanligDomene, epostMatcherFornavn, parseMasseinnleggelse } from "@/lib/masseinnleggelse";

describe("parseMasseinnleggelse", () => {
  it("skiller flerords-navn fra e-post", () => {
    expect(parseMasseinnleggelse("Ola Nordmann ola.nordmann@firma.no")).toEqual([
      { navn: "Ola Nordmann", epost: "ola.nordmann@firma.no" },
    ]);
  });

  it("håndterer linjer uten e-post", () => {
    expect(parseMasseinnleggelse("Kari Nordmann")).toEqual([{ navn: "Kari Nordmann", epost: null }]);
  });

  it("trimmer komma/semikolon rundt e-posten", () => {
    expect(parseMasseinnleggelse("Ola Nordmann, ola@firma.no,")).toEqual([
      { navn: "Ola Nordmann", epost: "ola@firma.no" },
    ]);
  });

  it("lowercaser e-posten", () => {
    expect(parseMasseinnleggelse("Ola Nordmann Ola.Nordmann@Firma.NO")).toEqual([
      { navn: "Ola Nordmann", epost: "ola.nordmann@firma.no" },
    ]);
  });

  it("dropper tomme linjer og trimmer whitespace", () => {
    expect(parseMasseinnleggelse("\n  Ola Nordmann ola@firma.no  \n\n\nKari Nordmann\n")).toEqual([
      { navn: "Ola Nordmann", epost: "ola@firma.no" },
      { navn: "Kari Nordmann", epost: null },
    ]);
  });

  it("bruker e-posten som navn-fallback hvis linjen kun er en e-post", () => {
    expect(parseMasseinnleggelse("ola@firma.no")).toEqual([{ navn: "ola@firma.no", epost: "ola@firma.no" }]);
  });
});

describe("epostMatcherFornavn", () => {
  it("matcher når fornavnet finnes i e-postens lokal-del", () => {
    expect(epostMatcherFornavn("Ola Nordmann", "ola.nordmann@firma.no")).toBe(true);
  });

  it("normaliserer æøå før sammenligning", () => {
    expect(epostMatcherFornavn("Øyvind Åsen", "oyvind.asen@firma.no")).toBe(true);
  });

  it("returnerer false ved tydelig avvik", () => {
    expect(epostMatcherFornavn("Ola Nordmann", "kari.hansen@firma.no")).toBe(false);
  });

  it("hopper over svært korte fornavn for å unngå falske varsler", () => {
    expect(epostMatcherFornavn("A Nordmann", "kari.hansen@firma.no")).toBe(true);
  });

  it("returnerer true når e-post mangler", () => {
    expect(epostMatcherFornavn("Ola Nordmann", null)).toBe(true);
  });
});

describe("epostHarUvanligDomene", () => {
  it("godtar .no-adresser", () => {
    expect(epostHarUvanligDomene("ola.nordmann@firma.no")).toBe(false);
  });

  it("godtar .com-adresser", () => {
    expect(epostHarUvanligDomene("ola.nordmann@firma.com")).toBe(false);
  });

  it("godtar appens eget no.experis.com-domene", () => {
    expect(epostHarUvanligDomene("vegard.gunnarson@no.experis.com")).toBe(false);
  });

  it("flagger uvanlige endelser", () => {
    expect(epostHarUvanligDomene("ola.nordmann@firma.org")).toBe(true);
  });

  it("returnerer false når e-post mangler", () => {
    expect(epostHarUvanligDomene(null)).toBe(false);
  });
});
