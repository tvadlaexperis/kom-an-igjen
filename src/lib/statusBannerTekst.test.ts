import { describe, expect, it } from "vitest";
import { statusBannerTekst } from "./statusBannerTekst";

describe("statusBannerTekst", () => {
  it("viser ingenting når databasen er oppe", () => {
    expect(statusBannerTekst({ databaseOppe: true })).toBeNull();
  });

  it("viser en konkret melding når databasen er nede", () => {
    expect(statusBannerTekst({ databaseOppe: false })).toMatch(/hente data/);
  });
});
