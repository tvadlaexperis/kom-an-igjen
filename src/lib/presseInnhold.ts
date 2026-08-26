import { eq } from "drizzle-orm";
import { db } from "@/db";
import { presseInnhold } from "@/db/schema";

export const PRESSE_ID = "hoved";

export const STANDARD_PRESSEINNHOLD = `Pressemelding — 26. august 2026

eVent skifter navn til Kom´an — eventyret fortsetter

eVent heter fra i dag Kom´an. Navnet er hentet rett fra bergensk hverdagsspråk — «kom'an igjen» — og ble, ifølge selskapet selv, valgt etter en usedvanlig grundig prosess som involverte fem bergensere, en shortlist ingen andre fikk se, og én liten skrå apostrof som nå er offisielt merkets signatur.

Hvorfor bytte navn på noe som knapt har rukket å bli gammelt?

Fordi et godt navn skal kunne ropes over et kontorlandskap. «eVent» kunne man si. «Kom´an» kan man rope. Selskapet understreker at dette ikke er en pivot, ikke en relansering og slett ikke et forsøk på å distrahere fra noe — det er rett og slett et bedre navn, funnet noe sent.

Hva skjer med det gamle navnet?

Ingenting dramatisk. Lenker, arrangementer og gjestelister følger med helt uendret inn i den nye æraen — kun bokstavene i fanen, logoen og footeren er byttet ut. eventyret, med andre ord, fortsetter — bare under et navn folk faktisk kan rope på en fredag.

«Vi holdt på ‘eVent’ lenge nok til at vi rakk å bli glad i det. Så fant vi noe vi ble enda gladere i.»
— Kom´an-teamet

—

Pressemelding — 18. august 2026

eVent og Experis inngår historisk samarbeid om all eventplanlegging

eVent, den nyoppstartede plattformen for digitale arrangementsinvitasjoner, kunngjør i dag et historisk samarbeid med Experis Bergen. Fra og med nå og ut august vil Experis benytte eVent til all eventplanlegging — fra sommerfester til minigolfkvelder.

Samarbeidet regnes internt som den mest betydningsfulle avtalen i eVent sin historie, en historie som på tidspunktet for denne pressemeldingen strekker seg mangfoldige timer tilbake.

Hva betyr dette i praksis?

Én lenke, ikke tjue regneark. Alle arrangementer opprettes og deles gjennom eVent — ingen flere Excel-ark med gjestelister som lever sitt eget liv i innboksen.

Allergier registreres digitalt. Gjester melder inn allergier selv, direkte i invitasjonen — ingen flere overraskelser på matbordet.

Alle svar på ett sted. Arrangøren ser opptelling per programpost i sanntid, uten å måtte purre manuelt.

«Vi har testet mange løsninger for å planlegge sosiale arrangementer opp gjennom årene. eVent er det første som faktisk føles laget for oss.»
— eVent-teamet`;

export async function hentPresseInnhold(): Promise<string> {
  try {
    const rader = await db.select().from(presseInnhold).where(eq(presseInnhold.id, PRESSE_ID)).limit(1);
    return rader[0]?.tekst ?? STANDARD_PRESSEINNHOLD;
  } catch (err) {
    console.error("presseinnhold-lasting feilet", err);
    return STANDARD_PRESSEINNHOLD;
  }
}
