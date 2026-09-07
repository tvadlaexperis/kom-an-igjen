import { describe, expect, it } from "vitest";
import { harNavngittInnloggingsTilgang } from "@/lib/orgPersonTilgang";

describe("orgPersonTilgang", () => {
  it("avviser når personraden er borte", () => {
    expect(harNavngittInnloggingsTilgang(undefined, "org-1")).toBe(false);
  });

  it("avviser når personen tilhører en annen organisasjon enn forventet", () => {
    const person = { organisasjonId: "org-2", epost: "vegard@no.experis.com" };
    expect(harNavngittInnloggingsTilgang(person, "org-1")).toBe(false);
  });

  it("avviser når e-posten er nullstilt (navngitt innlogging tilbakekalt)", () => {
    const person = { organisasjonId: "org-1", epost: null };
    expect(harNavngittInnloggingsTilgang(person, "org-1")).toBe(false);
  });

  it("tillater når organisasjonen matcher og e-post finnes", () => {
    const person = { organisasjonId: "org-1", epost: "vegard@no.experis.com" };
    expect(harNavngittInnloggingsTilgang(person, "org-1")).toBe(true);
  });
});
