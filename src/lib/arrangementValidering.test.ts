import { describe, expect, it } from "vitest";
import { validerArrangementTider } from "./arrangementValidering";

const start = new Date("2026-09-01T18:00:00Z");
const slutt = new Date("2026-09-01T22:00:00Z");

describe("validerArrangementTider", () => {
  it("godtar gyldige tider uten programposter", () => {
    expect(validerArrangementTider(start, slutt, [])).toBeNull();
  });

  it("godtar et arrangement uten sluttidspunkt", () => {
    const del = { navn: "Middag", tidspunkt: new Date("2026-12-01T00:00:00Z"), sluttTidspunkt: null };
    expect(validerArrangementTider(start, null, [del])).toBeNull();
  });

  it("avviser sluttidspunkt før starttidspunkt", () => {
    const ugyldigSlutt = new Date("2026-08-01T10:00:00Z");
    expect(validerArrangementTider(start, ugyldigSlutt, [])).toMatch(/etter starttidspunktet/);
  });

  it("avviser sluttidspunkt lik starttidspunkt", () => {
    expect(validerArrangementTider(start, start, [])).toMatch(/etter starttidspunktet/);
  });

  it("avviser en programpost som starter før arrangementet", () => {
    const del = { navn: "Innsjekk", tidspunkt: new Date("2026-09-01T17:00:00Z"), sluttTidspunkt: null };
    expect(validerArrangementTider(start, slutt, [del])).toMatch(/Innsjekk.*innenfor arrangementets tidsrom/);
  });

  it("avviser en programpost som starter etter arrangementets slutt", () => {
    const del = { navn: "Nachspiel", tidspunkt: new Date("2026-09-01T23:00:00Z"), sluttTidspunkt: null };
    expect(validerArrangementTider(start, slutt, [del])).toMatch(/Nachspiel.*innenfor arrangementets tidsrom/);
  });

  it("avviser en programpost hvis eget sluttidspunkt er før dens egen start", () => {
    const del = {
      navn: "Minigolf",
      tidspunkt: new Date("2026-09-01T19:00:00Z"),
      sluttTidspunkt: new Date("2026-09-01T18:30:00Z"),
    };
    expect(validerArrangementTider(start, slutt, [del])).toMatch(/Minigolf.*etter starttidspunktet/);
  });

  it("avviser en programpost som slutter etter arrangementets slutt", () => {
    const del = {
      navn: "Fest",
      tidspunkt: new Date("2026-09-01T20:00:00Z"),
      sluttTidspunkt: new Date("2026-09-01T23:30:00Z"),
    };
    expect(validerArrangementTider(start, slutt, [del])).toMatch(/Fest.*innenfor arrangementets tidsrom/);
  });

  it("godtar en programpost som ligger nøyaktig innenfor tidsrommet", () => {
    const del = {
      navn: "Middag",
      tidspunkt: start,
      sluttTidspunkt: slutt,
    };
    expect(validerArrangementTider(start, slutt, [del])).toBeNull();
  });
});
