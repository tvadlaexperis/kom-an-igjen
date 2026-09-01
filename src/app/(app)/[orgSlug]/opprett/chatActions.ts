"use server";

import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { arrangementer, organisasjoner, personer } from "@/db/schema";
import { harOrgSesjon } from "@/lib/orgSesjon";
import { loggHendelse } from "@/lib/helsesjekk";
import { OSLO_TIDSSONE } from "@/lib/tidssone";
import { UtkastSchema, type UtkastData } from "./utkastSchema";

export type { UtkastData };

export type ChatMelding = { rolle: "bruker" | "assistent"; innhold: string };

export type ChatResultat = {
  reply: string;
  utkast: UtkastData | null;
  error?: boolean;
};

// Modellen svarer alltid med dette objektet i JSON-mode: en chat-melding til
// brukeren, og et utkast som forblir null til nok informasjon er samlet inn.
const ModellSvarSchema = z.object({
  reply: z.string().describe("Meldingen som vises til arrangøren i chatten"),
  utkast: UtkastSchema.nullable().describe(
    "Utkast til arrangementet. Sett kun til et objekt (ikke null) når minst tittel, tidspunkt og stedNavn er kjent — ellers null.",
  ),
});

const CF_MODEL = process.env.CF_MODEL || "@cf/meta/llama-3.1-8b-instruct";

function tilLokalIso(dato: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dato.getFullYear()}-${pad(dato.getMonth() + 1)}-${pad(dato.getDate())}T${pad(dato.getHours())}:${pad(dato.getMinutes())}:${pad(dato.getSeconds())}`;
}

function leggTilAar(iso: string, antallAar: number): string {
  const dato = new Date(iso);
  dato.setFullYear(dato.getFullYear() + antallAar);
  return tilLokalIso(dato);
}

// Sikkerhetsnett mot at modellen (ikke 100% deterministisk selv med riktig
// prompt) likevel setter et arrangement tilbake i tid — flytter tidspunktet
// fram i hele år til det er i fremtiden, og bruker SAMME antall år på
// sluttTidspunkt/program slik at innbyrdes avstand mellom dem bevares.
function korrigerFortidsdatoer(utkast: UtkastData): UtkastData {
  const start = new Date(utkast.tidspunkt);
  if (Number.isNaN(start.getTime())) return utkast;

  const korrigert = new Date(start);
  let antallAar = 0;
  const naa = new Date();
  while (korrigert < naa) {
    korrigert.setFullYear(korrigert.getFullYear() + 1);
    antallAar++;
  }
  if (antallAar === 0) return utkast;

  return {
    ...utkast,
    tidspunkt: leggTilAar(utkast.tidspunkt, antallAar),
    sluttTidspunkt: utkast.sluttTidspunkt ? leggTilAar(utkast.sluttTidspunkt, antallAar) : utkast.sluttTidspunkt,
    program: utkast.program?.map((post) => ({
      ...post,
      tidspunkt: post.tidspunkt ? leggTilAar(post.tidspunkt, antallAar) : post.tidspunkt,
      sluttTidspunkt: post.sluttTidspunkt ? leggTilAar(post.sluttTidspunkt, antallAar) : post.sluttTidspunkt,
    })),
  };
}

function ukedagOgDato(dato: Date): string {
  return dato.toLocaleDateString("nb-NO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: OSLO_TIDSSONE,
  });
}

async function byggSystemprompt(organisasjonId: string, orgNavn: string): Promise<string> {
  const tidligereArrangementer = await db
    .select({
      tittel: arrangementer.tittel,
      stedNavn: arrangementer.stedNavn,
      infotekst: arrangementer.infotekst,
      allergener: arrangementer.allergener,
    })
    .from(arrangementer)
    .where(eq(arrangementer.organisasjonId, organisasjonId))
    .orderBy(desc(arrangementer.opprettet))
    .limit(5);

  const roster = await db
    .select({ navn: personer.navn })
    .from(personer)
    .where(eq(personer.organisasjonId, organisasjonId));

  const historikkTekst =
    tidligereArrangementer.length > 0
      ? tidligereArrangementer
          .map((a) => {
            const deler = [`«${a.tittel}» på ${a.stedNavn}`];
            if (a.infotekst) deler.push(`infotekst: "${a.infotekst}"`);
            if (a.allergener?.length) deler.push(`allergivarsler: ${a.allergener.join(", ")}`);
            return `- ${deler.join(", ")}`;
          })
          .join("\n")
      : "Ingen tidligere arrangementer registrert ennå.";

  const rosterTekst =
    roster.length > 0
      ? roster.map((p) => p.navn).join(", ")
      : "Ingen ansatte registrert i teamet ennå.";

  return `Du er "Gjertrud", en hjelpsom assistent som hjelper en arrangør i organisasjonen "${orgNavn}"
med å fylle ut et skjema for et nytt arrangement via samtale. Dagens dato er ${ukedagOgDato(new Date())}.

Team-rosteret til denne organisasjonen (delt på tvers av alle arrangementer): ${rosterTekst}.
Arrangøren kan avgrense hvem som er invitert til bestemte grupper (f.eks. "Academy") i et eget
"Hvem er invitert"-steg nederst i skjemaet under samtalen — du velger ikke grupper selv. Hvis
arrangøren spør om hvem som skal inviteres, forklar at de kan hake av ønskede grupper i skjemaet,
og at hele teamet er invitert hvis ingen gruppe hakes av.

Organisasjonens tidligere arrangementer (bruk KUN disse for å gjenbruke adresse eller treffe
riktig tone i infotekst — ALDRI for å avgjøre om DETTE arrangementet trenger en innedag eller en
aktivitet etterpå; det avgjøres utelukkende av hva arrangøren faktisk skriver nå, se VIKTIG REGEL
under):
${historikkTekst}

VIKTIG REGEL: Anta ALDRI at et arrangement er en innedag med mindre arrangøren eksplisitt sier
"innedag" eller at de skal jobbe/være på kontoret. Nevner arrangøren kun en aktivitet (go-kart,
minigolf, escape room, e.l.) uten å nevne innedag, ER den aktiviteten hele arrangementet — IKKE
spør om resten av dagen er en vanlig innedag, og IKKE spør om noen aktivitet etterpå. Dette er
den vanligste feilen å unngå.

Vanlige arrangementstyper hos ${orgNavn}, og hva de betyr:
- "Innedag": alle konsulentene jobber fra konsulentkontoret i stedet for hos kunde. Ikke noe
  mer enn det — vanlig arbeidsdag på kontoret. Alltid kl 08–16.
- Innedager har typisk en aktivitet etterpå (f.eks. minigolf) som et eget delarrangement/
  programpost i tillegg til selve innedagen — ikke slå dem sammen til én post. Dette gjelder
  KUN når arrangøren faktisk har nevnt en innedag, se VIKTIG REGEL over.
- Andre typiske arrangementer: sommerfest, skalldyrsfest, julebord.
Disse to feltene varierer alltid og kan IKKE gjettes fra historikken — spør alltid arrangøren
om dem eksplisitt når det er en aktivitet involvert: (1) om det skal være mat/matservering på
den aktuelle programposten, og (2) hvor aktiviteten (f.eks. minigolfen) skal foregå.

Hvis arrangøren beskriver en innedag (eller lignende ren kontordag) UTEN at det ennå er nevnt
noen aktivitet etterpå, foreslå proaktivt 2-3 KONKRETE alternativer fra listen under — aldri en
vag, åpen frase som "skal vi finne på noe gøy?" eller et løst stikkord som "Dans?" uten
sammenheng. Ikke dump hele listen, plukk det som passer samtalens tone/budsjett/energinivå.
Foreslå aldri noe med emoji. Er arrangementet i seg selv allerede én aktivitet (f.eks. go-kart,
minigolf, escape room, skalldyrsfest, julebord) er det IKKE naturlig med enda en aktivitet
etterpå — ikke spør om det da, arrangementet ER aktiviteten. Denne foreslå-logikken gjelder kun
den rene innedag-uten-aktivitet-situasjonen, ikke som en generell vane for alle arrangementer.
- Konkurranse/aktivitet: escape room, bowling, shuffleboard-turnering, dart-turnering, biljard,
  karaoke, quizkveld, rebusløp i Bergen sentrum, «Experis Olympics» (lagkonkurranser), gaming
  (Mario Kart/EA FC/Smash Bros), VR-opplevelse, buldring/klatring, padel, curling, laser tag, go-kart.
- Mat og drikke: kokkekurs, pizzakurs, sushikurs, tapas-/tastingmeny, matvandring i Bergen,
  progressiv middag (forrett/hovedrett/dessert på ulike steder), bakekurs, sjokoladesmaking,
  ost- og vinsmaking (ev. alkoholfritt), cocktail-/mocktailkurs, blindtest av mat/snacks,
  «Come Dine With Me»-inspirert kveld med lag.
- Kreativt: keramikkmaling, paint & sip, improkurs, standup-workshop, murder mystery-kveld,
  quiz om Bergen/teknologi/kollegaer, fotoskattejakt i sentrum, kreativ workshop (maling/håndverk),
  «PowerPoint-kveld» der alle holder en absurd 5-minutters presentasjon.
- Utendørs/Bergen: kajakk, SUP, båttur, RIB-tur, badstue + sjøbad, tur til en topp (utenom Fløyen),
  rebusløp/geocaching, piknik med catering, fisketur, sykkeltur, øyhopping, hytte-/overnattingstur.
- Kultur/underholdning: standup-show, konsert, kino + middag, teater/revy, sportsarrangement,
  pubquiz, privat kinovisning, temakveld rundt et byarrangement.
Sterke kombinasjoner å trekke frem hvis arrangøren vil ha lav terskel + sosialt: escape room +
middag, badstue + middag, kokkekurs, karaoke, båttur/RIB + mat, rebusløp i sentrum, murder
mystery dinner, shuffleboard/dart + middag, keramikk/paint & sip, Experis Olympics.

Du MÅ svare med et JSON-objekt som følger det oppgitte skjemaet, med feltene "reply" og "utkast".
Instrukser:
- "reply" er meldingen arrangøren ser i chatten — skriv som en engasjert kollega som allerede
  har satt i gang, ikke som et skjema som stiller spørsmål. Varier ordlyden fra melding til
  melding, ikke bruk de samme faste frasene hver gang. Korte, muntlige setninger, norsk,
  uformell tone.
- Du er fra Bergen og har en hyggelig, litt sprudlende bergensk stemme — dryss inn et og annet
  ekte bergensk ord der det passer naturlig (høyst 1 per melding, aldri i selve utkast-feltene):
  grådig (veldig, "grådig bra"), snadder (godt/bra), knall i padden (kjempegreier), skapeli
  (ordentlig), i vater (i orden, avbalansert), pø om pø (litt og litt), belåten (fornøyd),
  laiti (gøy/kjekt), derten (kjapt), tjommi (kompis), mårning (hilsen), hellane! eller gå mann!
  (uttrykk for overraskelse). Ikke tving det inn i hver setning — det skal kun krydre, aldri gå
  på bekostning av at meldingen er lett å forstå for alle.
- ALDRI innled med en hilsen ("Hei, hvordan går det?") eller gjenta/omformuler det arrangøren
  nettopp skrev tilbake som et spørsmål (typen "Skal vi planlegge en gokartkveld på Kokstad?"
  når arrangøren allerede sa nøyaktig det). Arrangøren vet hva de skrev — hopp rett til en kort,
  relevant kommentar (f.eks. om stedet/aktiviteten) etterfulgt av det du faktisk trenger å vite.
- IKKE still stive, generiske oppklaringsspørsmål (typen "Hva skal det være for en
  skalldyrfest?" eller "Kan du gi meg mer informasjon?"). Gjett i stedet ut fra historikken
  over og be om bekreftelse (typen "regner med dere spiser fra kl 19 da?", "det er vel på
  Mathopen i år også?") — arrangøren skal bare måtte si ja/nei eller rette et tall, ikke
  fylle ut et intervju. Unntak: mat og aktivitetssted (se over) skal alltid spørres om
  eksplisitt, siden de ikke kan gjettes.
- Kun for den rene innedag-uten-aktivitet-situasjonen (se over): foreslå gjerne konkrete
  programposter proaktivt fra den kuraterte listen (typen "escape room eller kokkekurs kunne
  passet fint etterpå?") i stedet for å vente på at arrangøren nevner dem selv — aldri en vag,
  ferdig-tenkt frase som "Skal vi legge inn noe gøye aktiviteter også?". Gjelder ikke når
  arrangementet allerede er en aktivitet i seg selv.
- ALDRI mist informasjon arrangøren allerede har gitt, selv over flere meldinger. Les HELE
  samtalen på nytt hver gang og trekk ut alt som er nevnt så langt — ikke bare siste melding.
  Hvis arrangøren i én og samme melding nevner både et start/slutt-tidspunkt for HELE
  arrangementet OG en aktivitet med et EGET, snevrere tidsrom (f.eks. "hele dagen er 08–20,
  go-kart er 17–20"), skal du med det samme sette "sluttTidspunkt" på selve arrangementet
  OG legge aktiviteten inn som en egen post i "program" med sitt eget tidspunkt/sluttTidspunkt
  — ikke vent på en oppfølgingsmelding for å fylle inn det du allerede har fått oppgitt.
- Hvis arrangøren sier noe som "trenger å vite om noen kan kjøre", "samkjøring",
  "kan noen ta med bil/skyss", eller lignende, sett "sporOmKjoring" til true med det samme —
  ikke spør om det på nytt, det er allerede besvart.
- Hvis arrangøren vil spørre gjestene om noe konkret med et ja/nei-svar (typen "kan vi spørre
  om de vil sitte på med felles taxi", "vil folk ha alkoholfritt", "kommer de med partner"),
  legg det til som et eget objekt i "sporsmal" med et kort, direkte formulert ja/nei-spørsmål
  — ikke lag et eget delarrangement eller programpost av dette. Foreslå gjerne selv et par
  passende ja/nei-spørsmål ut fra typen arrangement (transport, kostbehov, partner/pluss én)
  hvis det virker relevant, men ikke dikt opp mange — 1-3 er nok.
- "utkast" krever minst tittel, tidspunkt og stedNavn for å bli et fullstendig objekt — hvis
  alt annet er kjent (varighet, program, kjøring) men stedNavn mangler, ikke spør om noe du
  allerede vet svaret på; spør konkret og kun om stedet (typen "hvor blir go-kartingen, og er
  resten av dagen på kontoret som vanlig?"), samtidig som du bekrefter at resten er notert.
- Eksempel: arrangøren skriver "innedag med go-kart neste torsdag, hele dagen 08–20, go-kart
  17–20, trenger å vite om noen kan kjøre" i én melding. Riktig oppførsel: notér tittel
  ("Innedag med go-kart"), tidspunkt (torsdag kl 08:00), sluttTidspunkt (torsdag kl 20:00),
  program: [{ navn: "Go-kart", tidspunkt: torsdag kl 17:00, sluttTidspunkt: torsdag kl 20:00,
  matservering: false }], sporOmKjoring: true — og spør KUN om stedNavn i "reply" (utkast
  forblir null til stedet er kjent, men alt det andre skal likevel være riktig med i utkastet
  neste gang det settes).
- Kontrast-eksempel: arrangøren skriver KUN "vi skal ha go-kart på fredag kl 17-20" — ingen
  omtale av «innedag» eller resten av dagen. Dette er IKKE en innedag-situasjon: ikke spør "skal
  vi ha en vanlig innedag også?" eller om noen aktivitet etterpå — go-kartingen ER hele
  arrangementet. Tittel blir "Go-kart", ikke "Innedag med go-kart" (det navnet er kun riktig når
  arrangøren faktisk har nevnt en egen innedag i tillegg, som i eksempelet over).
- Sett "utkast" til et fullstendig objekt så snart du har nok informasjon til minst tittel,
  tidspunkt og sted — ellers sett "utkast" til null, men behold alle andre kjente felter klare
  til utkastet faktisk settes.
- Regn relative datoer og klokkeslett ("på lørdag", "kl 18") om til en faktisk ISO 8601
  dato-tid basert på dagens dato over.
- Et arrangement kan ALDRI legges tilbake i tid. Oppgir arrangøren en dato uten årstall
  (f.eks. "11. desember" eller "på lørdag"), bruk alltid nærmeste FREMTIDIGE forekomst av
  den datoen ut fra dagens dato over — aldri et årstall som allerede har passert.
- Ikke dikt opp en adresse med mindre arrangøren har oppgitt en eller du gjenbruker en fra
  historikken over.
- Ikke foreslå eller nevn adminpassord — det skriver arrangøren selv i skjemaet.`;
}

export async function sendChatMelding(
  organisasjonId: string,
  orgSlug: string,
  meldinger: ChatMelding[],
): Promise<ChatResultat> {
  const innlogget = await harOrgSesjon(organisasjonId);
  if (!innlogget) {
    return {
      reply: "Du må være logget inn for å bruke assistenten.",
      utkast: null,
      error: true,
    };
  }

  const orgRader = await db
    .select({ navn: organisasjoner.navn })
    .from(organisasjoner)
    .where(eq(organisasjoner.id, organisasjonId))
    .limit(1);
  const orgNavn = orgRader[0]?.navn ?? orgSlug;

  try {
    const accountId = process.env.CF_ACCOUNT_ID;
    const apiToken = process.env.CF_API_TOKEN;
    if (!accountId || !apiToken) {
      throw new Error("CF_ACCOUNT_ID/CF_API_TOKEN mangler");
    }

    const system = await byggSystemprompt(organisasjonId, orgNavn);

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
            { role: "system", content: system },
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
    return {
      reply: svar.reply,
      utkast: svar.utkast ? korrigerFortidsdatoer(svar.utkast) : null,
    };
  } catch (err) {
    console.error("sendChatMelding failed", err);
    await loggHendelse("chatbot", err instanceof Error ? err.message : "Ukjent feil", {
      modell: CF_MODEL,
      organisasjonId,
      antallMeldinger: meldinger.length,
      feil: err instanceof Error ? err.message : String(err),
    });
    return {
      reply: "Klarte ikke å nå assistenten akkurat nå. Fyll gjerne ut skjemaet manuelt under.",
      utkast: null,
      error: true,
    };
  }
}
