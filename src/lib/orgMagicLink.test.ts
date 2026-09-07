import { describe, expect, it, vi } from "vitest";
import { lagOrgMagicLinkToken, lesOrgMagicLinkToken } from "@/lib/orgMagicLink";

describe("orgMagicLink", () => {
  it("signerer og leser tilbake samme personId/orgId", () => {
    const token = lagOrgMagicLinkToken("person-1", "org-1");
    expect(lesOrgMagicLinkToken(token)).toEqual({ personId: "person-1", orgId: "org-1" });
  });

  it("avviser et tuklet token", () => {
    const token = lagOrgMagicLinkToken("person-1", "org-1");
    const tuklet = `${token}tuklet`;
    expect(lesOrgMagicLinkToken(tuklet)).toBeNull();
  });

  it("avviser et utløpt token", () => {
    vi.useFakeTimers();
    const token = lagOrgMagicLinkToken("person-1", "org-1");
    vi.advanceTimersByTime(16 * 60 * 1000);
    expect(lesOrgMagicLinkToken(token)).toBeNull();
    vi.useRealTimers();
  });
});
