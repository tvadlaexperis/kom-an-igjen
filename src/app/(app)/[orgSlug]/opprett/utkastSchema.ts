import { z } from "zod";

export const UtkastSchema = z.object({
  tittel: z.string().describe("Arrangementets tittel"),
  tidspunkt: z
    .string()
    .describe("Starttidspunkt som ISO 8601 dato-tid, f.eks. 2026-08-22T18:00:00"),
  sluttTidspunkt: z
    .string()
    .optional()
    .describe("Sluttidspunkt som ISO 8601 dato-tid, hvis kjent"),
  stedNavn: z.string().describe("Adresse eller stedsnavn"),
  infotekst: z
    .string()
    .optional()
    .describe("Velkomsthilsen og praktisk info til gjestene"),
  allergener: z
    .array(z.string())
    .optional()
    .describe("Arrangørens egne allergivarsler til alle gjester, f.eks. Skalldyr"),
  sporOmKjoring: z
    .boolean()
    .optional()
    .describe("Sant hvis arrangøren nevner lang reisevei/samkjøring og trenger å vite om gjester kan kjøre"),
  program: z
    .array(
      z.object({
        navn: z.string().describe("Navn på programposten, f.eks. Minigolf"),
        tidspunkt: z.string().optional().describe("ISO 8601 dato-tid for denne posten"),
        sluttTidspunkt: z.string().optional().describe("ISO 8601 dato-tid"),
        stedNavn: z.string().optional(),
        matservering: z.boolean().describe("Blir det servert mat på denne posten?"),
        matType: z.string().optional().describe("Hva slags mat, hvis matservering er sann"),
      }),
    )
    .optional(),
  sporsmal: z
    .array(
      z.object({
        tekst: z
          .string()
          .describe('Selve spørsmålet, formulert som et ja/nei-spørsmål, f.eks. "Vil du sitte på med felles taxi?"'),
      }),
    )
    .optional()
    .describe("Egne ja/nei-spørsmål arrangøren vil stille alle gjester ved påmelding"),
});

export type UtkastData = z.infer<typeof UtkastSchema>;
