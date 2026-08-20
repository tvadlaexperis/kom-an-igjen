import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { erTillattEpost } from "@/lib/internalAllowlist";

describe("internalAllowlist", () => {
  const opprinneligListe = process.env.INTERNAL_ALLOWLIST_EPOSTER;

  beforeEach(() => {
    delete process.env.INTERNAL_ALLOWLIST_EPOSTER;
  });

  afterEach(() => {
    process.env.INTERNAL_ALLOWLIST_EPOSTER = opprinneligListe;
  });

  it("avviser alle e-poster når listen er tom, uansett domene", () => {
    expect(erTillattEpost("vegard@no.experis.com")).toBe(false);
    expect(erTillattEpost("noen@gmail.com")).toBe(false);
  });

  it("tillater kun e-post som faktisk står i listen", () => {
    process.env.INTERNAL_ALLOWLIST_EPOSTER = "vegard.gunnarson@me.com,ekstern@annetfirma.no";
    expect(erTillattEpost("vegard.gunnarson@me.com")).toBe(true);
    expect(erTillattEpost("ekstern@annetfirma.no")).toBe(true);
    expect(erTillattEpost("ekstern2@annetfirma.no")).toBe(false);
  });

  it("sammenligner case-insensitivt og trimmer whitespace", () => {
    process.env.INTERNAL_ALLOWLIST_EPOSTER = " Vegard.Gunnarson@me.com ";
    expect(erTillattEpost("vegard.gunnarson@me.com")).toBe(true);
    expect(erTillattEpost("VEGARD.GUNNARSON@ME.COM")).toBe(true);
  });
});
