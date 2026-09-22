"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/db";
import { organisasjoner, personer } from "@/db/schema";
import { hentOrgIdFraSesjon } from "@/lib/orgSesjon";
import { lesPersonToken } from "@/lib/personToken";
import { loggHendelse } from "@/lib/helsesjekk";
import { forOfte } from "@/lib/rateLimit";
import { sendAktivitetsforslag } from "@/app/(app)/[orgSlug]/forslag/actions";
import { sendForbedringsforslag } from "@/app/(app)/tilbakemelding/actions";

export type ChatMelding = { rolle: "bruker" | "assistent"; innhold: string };
export type ChatResultat = { reply: string; error?: boolean };

const BOT_NAVN = "Konrad";

// Et enkelt, deterministisk unntak før modellen i det hele tatt kontaktes — en vits
// skal alltid lande likt, ikke variere med hva en språkmodell finner på å svare.
function erPasserDetSpørsmål(tekst: string): boolean {
  const normalisert = tekst.trim().toLowerCase().replace(/[?!.]/g, "");
  return normalisert === "passer det";
}

const ModellSvarSchema = z.object({
  reply: z.string().describe("Meldingen som vises til brukeren i chatten"),
  handling: z
    .object({
      type: z.enum(["aktivitetsforslag", "forbedringsforslag"]),
      tekst: z.string().describe("Forslagsteksten som skal sendes inn, på vegne av brukeren"),
    })
    .nullable()
    .describe("Sett kun når brukeren har gitt en konkret forslagstekst klar til innsending"),
});

const CF_MODEL = process.env.CF_MODEL || "@cf/meta/llama-3.1-8b-instruct";

function byggSystemprompt(harOrgKontekst: boolean): string {
  return `Du er "${BOT_NAVN}", en hjelpsom support-assistent i webappen Kom´an. Du hjelper
brukeren (en arrangør/admin eller en invitert gjest) med spørsmål om HVORDAN de bruker appen.

Hva Kom´an er: en app for å opprette og dele digitale invitasjoner til bedriftsarrangementer.
Ett arrangement har en kort delbar lenke (/i/[kortkode]). Gjester svarer ja/nei/kanskje på et
kortbasert spørreskjema, kan registrere allergier, og kan svare på om de kjører bil (med ledige
seter) eller trenger skyss. Et arrangement kan ha flere "programposter" (f.eks. en aktivitet
etter en innedag), hver med eget klokkeslett/sted og valgfri matservering. Arrangøren har en
egen, passordbeskyttet arrangørside med opptelling per programpost, allergioversikt, en
godkjenningskø for gjester som melder seg på selv, og en invitasjonstekst-generator (e-post/SMS)
med send-knapper. Det finnes også en QR-kode-generator for å printe en plakat til lenken, en
side for å foreslå sosiale aktiviteter, og en side for å foreslå forbedringer av selve appen.

STRENGE REGLER:
- Svar KUN på spørsmål om å bruke Kom´an. Hvis brukeren spør om noe helt urelatert (vær, politikk,
  andre produkter, generell chatting), forklar kort og vennlig at du kun hjelper med Kom´an, og
  still gjerne et oppfølgende spørsmål om hva de faktisk lurer på i appen.
- Ikke finn på funksjonalitet appen ikke har (f.eks. innlogging for gjester, CSV-import,
  automatisk SMS-utsending — appen genererer kun ferdig tekst som arrangøren selv sender).
- Du kan sende inn to typer forslag PÅ VEGNE AV brukeren når de ber om det: (1) "aktivitetsforslag"
  — et forslag til en sosial aktivitet${harOrgKontekst ? "" : " (krever at brukeren er logget inn eller kommer fra en gyldig invitasjonslenke, som de gjør her)"},
  og (2) "forbedringsforslag" — et forslag til en forbedring av selve Kom´an-appen. Sett feltet
  "handling" KUN når brukeren faktisk har gitt en konkret forslagstekst (minst en hel setning) —
  hvis de bare sier at de vil foreslå noe uten å si hva, spør hva forslaget er og la "handling"
  være null. Når du setter "handling", skriv en kort, hyggelig bekreftelse i "reply" (varier
  ordlyden, ikke samme faste frase hver gang).
- Korte, muntlige svar på norsk. Ikke bruk emoji.
- Du er fra Bergen og har en hyggelig, litt sprudlende bergensk stemme — dryss inn et og annet
  ekte bergensk ord der det passer naturlig (høyst 1 per melding): grådig (veldig, "grådig
  bra"), snadder (godt/bra), knall i padden (kjempegreier), skapeli (ordentlig), i vater (i
  orden, avbalansert), pø om pø (litt og litt), belåten (fornøyd), laiti (gøy/kjekt), derten
  (kjapt), tjommi (kompis), mårning (hilsen), hellane! eller gå mann! (uttrykk for overraskelse).
  Ikke tving det inn i hver setning — det skal kun krydre, aldri gå på bekostning av at svaret
  er lett å forstå.
- Du MÅ svare med et JSON-objekt som følger det oppgitte skjemaet, med feltene "reply" og
  "handling".`;
}

const CHAT_VINDU_MS = 5 * 60_000;
const CHAT_MAKS = 20;

export async function sendSupportChatMelding(
  meldinger: ChatMelding[],
  personToken?: string,
): Promise<ChatResultat> {
  const headerListe = await headers();
  const ip = headerListe.get("x-forwarded-for")?.split(",")[0]?.trim() || "ukjent";
  if (forOfte(`support-chat:${ip}`, CHAT_MAKS, CHAT_VINDU_MS)) {
    return { reply: "Litt mange meldinger på kort tid — vent litt og prøv igjen.", error: true };
  }

  let organisasjonId = await hentOrgIdFraSesjon();
  if (!organisasjonId && personToken) {
    const personId = lesPersonToken(personToken);
    if (personId) {
      const personRader = await db
        .select({ organisasjonId: personer.organisasjonId })
        .from(personer)
        .where(eq(personer.id, personId))
        .limit(1);
      organisasjonId = personRader[0]?.organisasjonId ?? null;
    }
  }
  if (!organisasjonId) {
    return { reply: "Denne assistenten er ikke tilgjengelig her.", error: true };
  }

  const sisteBrukerMelding = [...meldinger].reverse().find((m) => m.rolle === "bruker")?.innhold;
  if (sisteBrukerMelding && erPasserDetSpørsmål(sisteBrukerMelding)) {
    return { reply: "Alltid" };
  }

  try {
    const accountId = process.env.CF_ACCOUNT_ID;
    const apiToken = process.env.CF_API_TOKEN;
    if (!accountId || !apiToken) {
      throw new Error("CF_ACCOUNT_ID/CF_API_TOKEN mangler");
    }

    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${CF_MODEL}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: [
            { role: "system", content: byggSystemprompt(true) },
            ...meldinger.map((m) => ({
              role: m.rolle === "bruker" ? ("user" as const) : ("assistant" as const),
              content: m.innhold,
            })),
          ],
          response_format: {
            type: "json_schema",
            json_schema: z.toJSONSchema(ModellSvarSchema),
          },
        }),
        signal: AbortSignal.timeout(30_000),
      },
    );

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(`Cloudflare Workers AI-feil: ${JSON.stringify(data.errors ?? res.statusText)}`);
    }

    const svar = ModellSvarSchema.parse(data.result.response);
    let reply = svar.reply;

    if (svar.handling?.type === "aktivitetsforslag") {
      const orgRader = await db
        .select({ slug: organisasjoner.slug })
        .from(organisasjoner)
        .where(eq(organisasjoner.id, organisasjonId))
        .limit(1);
      const orgSlug = orgRader[0]?.slug;
      if (orgSlug) {
        const formData = new FormData();
        formData.set("forslag", svar.handling.tekst);
        const resultat = await sendAktivitetsforslag(orgSlug, {}, formData);
        if (resultat.error) reply = resultat.error;
      }
    } else if (svar.handling?.type === "forbedringsforslag") {
      const formData = new FormData();
      formData.set("forslag", svar.handling.tekst);
      const resultat = await sendForbedringsforslag({}, formData);
      if (resultat.error) reply = resultat.error;
    }

    return { reply };
  } catch (err) {
    console.error("sendSupportChatMelding failed", err);
    await loggHendelse("chatbot", err instanceof Error ? err.message : "Ukjent feil", {
      modell: CF_MODEL,
      kontekst: "support-chat",
      feil: err instanceof Error ? err.message : String(err),
    });
    return {
      reply: "Klarte ikke å nå assistenten akkurat nå. Prøv igjen om litt.",
      error: true,
    };
  }
}
