import { describe, expect, it } from "vitest";
import { lagPersonToken, lesPersonToken } from "@/lib/personToken";

describe("personToken", () => {
  it("signerer og leser tilbake samme personId", () => {
    const token = lagPersonToken("person-123");
    expect(lesPersonToken(token)).toBe("person-123");
  });

  it("avviser et tuklet token", () => {
    const token = lagPersonToken("person-123");
    const tuklet = `${token}tuklet`;
    expect(lesPersonToken(tuklet)).toBeNull();
  });

  it("avviser et token uten separator", () => {
    expect(lesPersonToken("ikke-et-gyldig-token")).toBeNull();
  });
});
