import { validerArrangementTider, type ProgramPostTid } from "@/lib/arrangementValidering";

// Speiler parsingen i src/app/(app)/[orgSlug]/opprett/actions.ts (en "use server"-fil,
// som kun kan eksportere async-funksjoner — parseDato/parseKoordinat kan derfor ikke
// importeres derfra og dupliseres bevisst her i stedet).
function parseDato(raw: string): Date | null {
  if (!raw) return null;
  const dato = new Date(raw);
  return Number.isNaN(dato.getTime()) ? null : dato;
}

export type OpprettFeil = { felt: string; melding: string };

// Klient-trygg speiling av valideringen i opprettArrangement — kjøres FØR innsending
// for umiddelbar respons (ingen tur-retur til serveren), mens actions.ts fortsatt gjør
// den samme sjekken server-side som eneste egentlige sikkerhetsnett (JS av / manipulert
// innsending). Feltnøklene matcher data-field-wrapperne i OpprettForm.tsx.
export function validerOpprettFormData(formData: FormData): OpprettFeil | null {
  const tittel = String(formData.get("tittel") ?? "").trim();
  const tidspunktRaw = String(formData.get("tidspunkt") ?? "");
  const stedNavn = String(formData.get("stedNavn") ?? "").trim();

  if (!tittel) return { felt: "tittel", melding: "Fyll ut tittel." };
  if (!tidspunktRaw) return { felt: "tidspunkt", melding: "Fyll ut tidspunkt." };
  if (!stedNavn) return { felt: "sted", melding: "Fyll ut sted." };

  const tidspunkt = parseDato(tidspunktRaw);
  if (!tidspunkt) return { felt: "tidspunkt", melding: "Ugyldig tidspunkt." };

  const sluttTidspunkt = parseDato(String(formData.get("sluttTidspunkt") ?? ""));

  const delarrangementNavn = formData.getAll("delarrangementNavn").map(String);
  const delarrangementTidspunkt = formData.getAll("delarrangementTidspunkt").map(String);
  const delarrangementSluttTidspunkt = formData.getAll("delarrangementSluttTidspunkt").map(String);

  const delarrangementRader: ProgramPostTid[] = delarrangementNavn
    .map((navn, i) => ({
      navn: navn.trim(),
      tidspunkt: parseDato(delarrangementTidspunkt[i] || tidspunktRaw) ?? tidspunkt,
      sluttTidspunkt: parseDato(delarrangementSluttTidspunkt[i] || ""),
      domIndex: i,
    }))
    .filter((rad) => rad.navn);

  const tidsfeil = validerArrangementTider(tidspunkt, sluttTidspunkt, delarrangementRader);
  if (tidsfeil) {
    return {
      felt: tidsfeil.delIndex !== undefined ? `del-${tidsfeil.delIndex}-tidspunkt` : "sluttTidspunkt",
      melding: tidsfeil.melding,
    };
  }

  return null;
}
