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
    // Bevisst regnet ut fra "nå" (ikke en fast dato) — sendChatMelding korrigerer
    // automatisk fortidsdatoer til nærmeste fremtidige år, så en hardkodet fast
    // dato ville sluttet å matche etter hvert som tiden går forbi den.
    const framtidig = new Date();
    framtidig.setDate(framtidig.getDate() + 30);
    const pad = (n: number) => String(n).padStart(2, "0");
    const tidspunkt = `${framtidig.getFullYear()}-${pad(framtidig.getMonth() + 1)}-${pad(framtidig.getDate())}T18:00:00`;

    const utkastFraModell = {
      tittel: "Skalldyrsfest",
      tidspunkt,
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

  it("korrigerer et fortidsdatert utkast fram til nærmeste fremtidige år, og bevarer avstanden til sluttTidspunkt/program", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        result: {
          response: {
            reply: "Satt opp julebord!",
            utkast: {
              tittel: "Julebord",
              tidspunkt: "2023-12-11T18:00:00",
              sluttTidspunkt: "2023-12-11T23:00:00",
              stedNavn: "Kontoret",
              program: [
                { navn: "Middag", tidspunkt: "2023-12-11T19:00:00", matservering: true },
              ],
            },
          },
        },
      }),
    }) as unknown as typeof fetch;

    const resultat = await sendChatMelding("org-1", "experis-bergen", [
      { rolle: "bruker", innhold: "Vi skal ha julebord 11. desember" },
    ]);

    expect(resultat.utkast).not.toBeNull();
    const naa = new Date();
    expect(new Date(resultat.utkast!.tidspunkt).getTime()).toBeGreaterThan(naa.getTime());
    // 11. desember kl 18 → 23 er 5 timer, uansett hvilket år den ble flyttet til.
    const start = new Date(resultat.utkast!.tidspunkt);
    const slutt = new Date(resultat.utkast!.sluttTidspunkt!);
    expect(slutt.getTime() - start.getTime()).toBe(5 * 60 * 60 * 1000);
    expect(start.getMonth()).toBe(11); // desember
    expect(start.getDate()).toBe(11);
    const programStart = new Date(resultat.utkast!.program![0].tidspunkt!);
    expect(programStart.getFullYear()).toBe(start.getFullYear());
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
