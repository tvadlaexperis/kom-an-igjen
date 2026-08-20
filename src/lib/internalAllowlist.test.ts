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

  it("tillater alle på no.experis.com-domenet", () => {
    expect(erTillattEpost("vegard@no.experis.com")).toBe(true);
    expect(erTillattEpost("Noen.Annen@no.experis.com")).toBe(true);
  });

  it("avviser andre domener når unntakslisten er tom", () => {
    expect(erTillattEpost("noen@gmail.com")).toBe(false);
  });

  it("tillater e-post i unntakslisten selv utenfor domenet", () => {
    process.env.INTERNAL_ALLOWLIST_EPOSTER = "ekstern@annetfirma.no";
    expect(erTillattEpost("ekstern@annetfirma.no")).toBe(true);
    expect(erTillattEpost("ekstern2@annetfirma.no")).toBe(false);
  });
});
