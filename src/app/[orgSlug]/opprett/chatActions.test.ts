import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/orgSesjon", () => ({
  harOrgSesjon: vi.fn().mockResolvedValue(true),
}));

// Drizzles select()-kjede er en thenable — denne stubben imiterer nok av
// .from()/.where()/.orderBy()/.limit()-API-et til at sendChatMelding/
// byggSystemprompt kan kjøre uendret, og løser til den gitte fixturen.
function lagKjede(resultat: unknown[]) {
  const kjede = {
    from: () => kjede,
    where: () => kjede,
    orderBy: () => kjede,
    limit: () => kjede,
    then: (resolve: (verdi: unknown[]) => void) => resolve(resultat),
  };
  return kjede;
}

const select = vi.fn();

vi.mock("@/db", () => ({
  db: { select: (...args: unknown[]) => select(...args) },
}));

const { sendChatMelding } = await import("./chatActions");
const { UtkastSchema } = await import("./utkastSchema");
type ChatMelding = { rolle: "bruker" | "assistent"; innhold: string };

describe("sendChatMelding", () => {
  const opprinneligFetch = global.fetch;
  const opprinneligEnv = { ...process.env };

  beforeEach(() => {
    select.mockReset();
    // Rekkefølge i chatActions.ts: organisasjoner, så arrangementer, så personer.
    select
      .mockReturnValueOnce(lagKjede([{ navn: "Experis Bergen" }]))
      .mockReturnValueOnce(lagKjede([]))
      .mockReturnValueOnce(lagKjede([{ navn: "Vegard" }]));
    process.env.CF_ACCOUNT_ID = "test-account";
    process.env.CF_API_TOKEN = "test-token";
  });

  afterEach(() => {
    global.fetch = opprinneligFetch;
    process.env = { ...opprinneligEnv };
    vi.restoreAllMocks();
  });

  it("returnerer et utkast med riktig shape når Cloudflare-modellen svarer med nok informasjon", async () => {
    const utkastFraModell = {
      tittel: "Skalldyrsfest",
      tidspunkt: "2026-08-22T18:00:00",
      stedNavn: "Storingavika, Mathopen, Bergen",
    };

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        result: {
          response: {
            reply: "Jeg har fylt ut skjemaet under!",
            utkast: utkastFraModell,
          },
        },
      }),
    }) as unknown as typeof fetch;

    const meldinger: ChatMelding[] = [
      { rolle: "bruker", innhold: "Vi skal ha skalldyrsfest på lørdag kl 18 på Storingavika" },
    ];

    const resultat = await sendChatMelding("org-1", "experis-bergen", meldinger);

    expect(resultat.error).toBeUndefined();
    expect(resultat.reply).toBe("Jeg har fylt ut skjemaet under!");
    expect(UtkastSchema.parse(resultat.utkast)).toMatchObject(utkastFraModell);
    expect(global.fetch).toHaveBeenCalledTimes(1);

    const [url, init] = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(url).toContain("/ai/run/@cf/meta/llama-3.1-8b-instruct");
    expect(JSON.parse(init.body).response_format.type).toBe("json_schema");
  });

  it("returnerer en brukervisning-feilmelding uten å kaste når Cloudflare-kallet feiler", async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error("network down")) as unknown as typeof fetch;

    const resultat = await sendChatMelding("org-1", "experis-bergen", [
      { rolle: "bruker", innhold: "Hei" },
    ]);

    expect(resultat.error).toBe(true);
    expect(resultat.utkast).toBeNull();
    expect(resultat.reply).toMatch(/ikke å nå assistenten/);
  });
});
