import { byggEpostHtml, escapeHtml } from "@/lib/epostMal";
import { osloMidnatt, OSLO_TIDSSONE } from "@/lib/tidssone";

type Periode = { tidspunkt: Date; sluttTidspunkt: Date | null };

const dagFormat = new Intl.DateTimeFormat("nb-NO", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: OSLO_TIDSSONE,
});
const tidFormat = new Intl.DateTimeFormat("nb-NO", { hour: "2-digit", minute: "2-digit", timeZone: OSLO_TIDSSONE });

function formaterPeriode({ tidspunkt, sluttTidspunkt }: Periode): string {
  const start = `${dagFormat.format(tidspunkt)} kl. ${tidFormat.format(tidspunkt)}`;
  if (!sluttTidspunkt) return start;
  const sammeDag = osloMidnatt(tidspunkt).getTime() === osloMidnatt(sluttTidspunkt).getTime();
  return sammeDag
    ? `${start}–${tidFormat.format(sluttTidspunkt)}`
    : `${start} – ${dagFormat.format(sluttTidspunkt)} kl. ${tidFormat.format(sluttTidspunkt)}`;
}

export function lagInvitasjonsSms(input: {
  tittel: string;
  stedNavn: string;
  lenke: string;
  periode: Periode;
}): string {
  const periodeTekst = formaterPeriode(input.periode);
  return `Du er invitert til ${input.tittel}, ${periodeTekst}, ${input.stedNavn}. Meld deg på: ${input.lenke}`;
}

// Personlig e-postvariant adressert til én navngitt mottaker med deres egen
// personlige lenke — brukt av sendInvitasjoner.
export function lagPersonligInvitasjonsepost(input: {
  navn: string;
  tittel: string;
  stedNavn: string;
  lenke: string;
  periode: Periode;
  delarrangementNavn: string[];
  infotekst?: string | null;
  forslagUrl: string;
  tilbakemeldingUrl: string;
}): { emne: string; tekst: string; html: string } {
  const periodeTekst = formaterPeriode(input.periode);
  const delTekst =
    input.delarrangementNavn.length > 0
      ? `\nDette skjer:\n${input.delarrangementNavn.map((navn) => `• ${navn}`).join("\n")}\n`
      : "";
  const infotekstTekst = input.infotekst ? `\n${input.infotekst}\n` : "";

  const tekst = `Hei ${input.navn}!

Du er invitert til ${input.tittel}!

Tid: ${periodeTekst}
Sted: ${input.stedNavn}
${delTekst}${infotekstTekst}
Meld deg på her: ${input.lenke}

Vi gleder oss til å se deg!

---
Har du et forslag til en sosial aktivitet? ${input.forslagUrl}
Forbedringsforslag til Kom´an: ${input.tilbakemeldingUrl}`;

  const delerHtml =
    input.delarrangementNavn.length > 0
      ? `<p style="margin:16px 0 4px;font-weight:600;">Dette skjer:</p>
         <ul style="margin:0 0 4px;padding-left:20px;">${input.delarrangementNavn
           .map((navn) => `<li>${escapeHtml(navn)}</li>`)
           .join("")}</ul>`
      : "";

  const infotekstHtml = input.infotekst
    ? `<p style="margin:16px 0 0;white-space:pre-line;color:#3a3a3c;">${escapeHtml(input.infotekst)}</p>`
    : "";

  const innholdHtml = `<p style="margin:0 0 12px;font-size:17px;font-weight:600;">Du er invitert til ${escapeHtml(input.tittel)}!</p>
    <p style="margin:0 0 4px;"><strong>Tid:</strong> ${escapeHtml(periodeTekst)}</p>
    <p style="margin:0;"><strong>Sted:</strong> ${escapeHtml(input.stedNavn)}</p>
    ${delerHtml}
    ${infotekstHtml}
    <p style="margin:16px 0 0;">Vi gleder oss til å se deg, ${escapeHtml(input.navn)}!</p>`;

  const html = byggEpostHtml({
    forhandsvisning: `Du er invitert til ${input.tittel}`,
    innholdHtml,
    knapp: { tekst: "Meld deg på", url: input.lenke },
    footerLenker: [
      { tekst: "Foreslå en aktivitet", url: input.forslagUrl },
      { tekst: "Foreslå en forbedring", url: input.tilbakemeldingUrl },
    ],
  });

  return { emne: `Du er invitert til ${input.tittel}`, tekst, html };
}

// Sendes når en admin godkjenner en selvregistrert gjest — bekrefter at de nå
// er med, og peker videre til deres personlige invitasjonslenke.
export function lagGodkjentEpost(input: {
  navn: string;
  tittel: string;
  lenke: string;
}): { emne: string; tekst: string; html: string } {
  const tekst = `Hei ${input.navn}!

Du er godkjent som gjest til ${input.tittel}.

Se invitasjonen og svar her: ${input.lenke}

Vi gleder oss til å se deg!`;

  const innholdHtml = `<p style="margin:0 0 12px;font-size:17px;font-weight:600;">Du er godkjent!</p>
    <p style="margin:0;">Du er nå godkjent som gjest til ${escapeHtml(input.tittel)}.</p>
    <p style="margin:16px 0 0;">Vi gleder oss til å se deg, ${escapeHtml(input.navn)}!</p>`;

  const html = byggEpostHtml({
    forhandsvisning: `Du er godkjent til ${input.tittel}`,
    innholdHtml,
    knapp: { tekst: "Se invitasjonen", url: input.lenke },
  });

  return { emne: `Du er godkjent til ${input.tittel}`, tekst, html };
}
