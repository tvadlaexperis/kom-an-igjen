import { describe, expect, it } from "vitest";
import { tilSetningsformat } from "./tekstFormat";
import { tilFilnavn, genererIcs } from "./ics";
import { nyKortkode } from "./id";

describe("tekstFormat.tilSetningsformat", () => {
  it("capitalizes sentences and lowers ALL CAPS", () => {
    const input = "THIS IS FUN. is it not? yes!\nnew line here.";
    const out = tilSetningsformat(input);
    expect(out).toBe("This is fun. Is it not? Yes!\nNew line here.");
  });

  it("preserves capitalized names written mid-sentence", () => {
    const input = "Hilsen Torstein, Ole og Nils";
    const out = tilSetningsformat(input);
    expect(out).toBe("Hilsen Torstein, Ole og Nils");
  });
});

describe("ics utilities", () => {
  it("generates valid ICS with escaped description and URL", () => {
    const start = new Date(Date.UTC(2026, 8, 5, 18, 0, 0)); // 2026-09-05T18:00:00Z
    const slutt = new Date(Date.UTC(2026, 8, 5, 20, 0, 0));
    const ics = genererIcs({
      uid: "test-id",
      tittel: "Møte, med spesial;tegn",
      start,
      slutt,
      sted: "Kaffé \nSted",
      beskrivelse: "Line1\nLine2",
      url: "https://example.invalid/event/1",
    });

    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("SUMMARY:");
    // Title should have escaped comma and escaped semicolon before 'tegn'
    expect(ics).toContain('\\,');
    expect(ics).toContain('\\;tegn');
    expect(ics).toContain("DTSTART:20260905T180000Z");
    expect(ics).toContain("DTEND:20260905T200000Z");
    expect(ics).toContain("URL:https://example.invalid/event/1");
    // Description should contain the URL hint text (line-folding may split the URL)
    expect(ics).toContain("Se all info og svar:");
    expect(ics).toContain("https://example.invalid/event/1");
  });

  it("creates filesystem-safe filenames with norwegian chars", () => {
    expect(tilFilnavn("ÆØÅ hello"))
      .toBe("aeoa-hello");
  });
});

describe("id.nyKortkode", () => {
  it("generates a 5-char lowercase alphanumeric code", () => {
    const kode = nyKortkode();
    expect(kode).toMatch(/^[a-z0-9]{5}$/);
  });
});
