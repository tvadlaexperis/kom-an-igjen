import { describe, expect, it, vi } from "vitest";
import { lagMagicLinkToken, lesMagicLinkToken } from "@/lib/internalMagicLink";

describe("internalMagicLink", () => {
  it("signerer og leser tilbake samme e-post", () => {
    const token = lagMagicLinkToken("vegard@no.experis.com");
    expect(lesMagicLinkToken(token)).toBe("vegard@no.experis.com");
  });

  it("avviser et tuklet token", () => {
    const token = lagMagicLinkToken("vegard@no.experis.com");
    const tuklet = `${token}tuklet`;
    expect(lesMagicLinkToken(tuklet)).toBeNull();
  });

  it("avviser et utløpt token", () => {
    vi.useFakeTimers();
    const token = lagMagicLinkToken("vegard@no.experis.com");
    vi.advanceTimersByTime(16 * 60 * 1000);
    expect(lesMagicLinkToken(token)).toBeNull();
    vi.useRealTimers();
  });
});
