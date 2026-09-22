import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { osloMidnatt, parseOsloDato, tilOsloIso } from "@/lib/tidssone";

// Prod (Vercel) kjører i UTC, lokal dev kjører typisk i Europe/Oslo — en tidssone-bug her
// er usynlig lokalt og slår kun ut i prod. Testene tvinger derfor kjøretidsmiljøet til UTC
// (samme som Vercel) for å faktisk fange regresjonen (jf. 2026-09-02-hendelsen: arrangement
// opprettet med kl. 17:30 viste 19:30 i utsendt invitasjon).
describe("parseOsloDato / tilOsloIso (TZ=UTC, som på Vercel)", () => {
  const opprinneligTz = process.env.TZ;

  beforeEach(() => {
    process.env.TZ = "UTC";
  });

  afterEach(() => {
    process.env.TZ = opprinneligTz;
  });

  it("tolker en naiv skjemastreng som Oslo-klokkeslett, ikke UTC", () => {
    const dato = parseOsloDato("2026-09-15T17:30:00");
    expect(dato).not.toBeNull();
    const oslo = new Intl.DateTimeFormat("nb-NO", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Europe/Oslo",
    }).format(dato!);
    expect(oslo).toBe("17:30");
  });

  it("gir korrekt offset i sommertid (CEST, UTC+2)", () => {
    const dato = parseOsloDato("2026-07-01T12:00:00")!;
    expect(dato.toISOString()).toBe("2026-07-01T10:00:00.000Z");
  });

  it("gir korrekt offset i vintertid (CET, UTC+1)", () => {
    const dato = parseOsloDato("2026-01-15T12:00:00")!;
    expect(dato.toISOString()).toBe("2026-01-15T11:00:00.000Z");
  });

  it("returnerer null for tom/ugyldig streng", () => {
    expect(parseOsloDato("")).toBeNull();
    expect(parseOsloDato("ikke en dato")).toBeNull();
  });

  it("tilOsloIso er den eksakte motsatte operasjonen av parseOsloDato", () => {
    const raw = "2026-09-15T17:30:00";
    const dato = parseOsloDato(raw)!;
    expect(tilOsloIso(dato)).toBe(raw);
  });

  it("osloMidnatt er upåvirket (regresjonsvern for eksisterende funksjon)", () => {
    // osloMidnatt returnerer den norske kalenderdagen representert som midnatt UTC (en
    // "dag-nøkkel" for samme-dag-sammenligninger, ikke det faktiske UTC-instantet for
    // midnatt i Oslo) — se kommentaren på funksjonen selv.
    const dato = parseOsloDato("2026-09-15T23:30:00")!;
    const midnatt = osloMidnatt(dato);
    expect(midnatt.toISOString()).toBe("2026-09-15T00:00:00.000Z");
  });
});
