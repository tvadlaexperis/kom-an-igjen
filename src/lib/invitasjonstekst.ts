import { byggEpostHtml, escapeHtml } from "@/lib/epostMal";

type Periode = { tidspunkt: Date; sluttTidspunkt: Date | null };

const dagFormat = new Intl.DateTimeFormat("nb-NO", {
  weekday: "long",
  day: "numeric",
  month: "long",
});
const tidFormat = new Intl.DateTimeFormat("nb-NO", { hour: "2-digit", minute: "2-digit" });

function formaterPeriode({ tidspunkt, sluttTidspunkt }: Periode): string {
  const start = `${dagFormat.format(tidspunkt)} kl. ${tidFormat.format(tidspunkt)}`;
  if (!sluttTidspunkt) return start;
  const sammeDag = tidspunkt.toDateString() === sluttTidspunkt.toDateString();
  return sammeDag
    ? `${start}–${tidFormat.format(sluttTidspunkt)}`
    : `${start} – ${dagFormat.format(sluttTidspunkt)} kl. ${tidFormat.format(sluttTidspunkt)}`;
}

export function lagInvitasjonstekster(input: {
  tittel: string;
  stedNavn: string;
  lenke: string;
  periode: Periode;
  delarrangementNavn: string[];
}) {
  const periodeTekst = formaterPeriode(input.periode);
  const delTekst =
    input.delarrangementNavn.length > 0
      ? `\nDette skjer:\n${input.delarrangementNavn.map((navn) => `• ${navn}`).join("\n")}\n`
      : "";

  const epost = `Hei!

Du er invitert til ${input.tittel}!

Tid: ${periodeTekst}
Sted: ${input.stedNavn}
${delTekst}
Meld deg på her: ${input.lenke}

Vi gleder oss til å se deg!`;

  const sms = `Du er invitert til ${input.tittel}, ${periodeTekst}, ${input.stedNavn}. Meld deg på: ${input.lenke}`;

  return { epost, sms };
}

// Samme tekstmønster som lagInvitasjonstekster sin e-postvariant, men adressert til én
// navngitt mottaker med deres egen personlige lenke — brukt av sendInvitasjoner.
export function lagPersonligInvitasjonsepost(input: {
  navn: string;
  tittel: string;
  stedNavn: string;
  lenke: string;
  periode: Periode;
  delarrangementNavn: string[];
}): { emne: string; tekst: string; html: string } {
  const periodeTekst = formaterPeriode(input.periode);
  const delTekst =
    input.delarrangementNavn.length > 0
      ? `\nDette skjer:\n${input.delarrangementNavn.map((navn) => `• ${navn}`).join("\n")}\n`
      : "";

  const tekst = `Hei ${input.navn}!

Du er invitert til ${input.tittel}!

Tid: ${periodeTekst}
Sted: ${input.stedNavn}
${delTekst}
Meld deg på her: ${input.lenke}

Vi gleder oss til å se deg!`;

  const delerHtml =
    input.delarrangementNavn.length > 0
      ? `<p style="margin:16px 0 4px;font-weight:600;">Dette skjer:</p>
         <ul style="margin:0 0 4px;padding-left:20px;">${input.delarrangementNavn
           .map((navn) => `<li>${escapeHtml(navn)}</li>`)
           .join("")}</ul>`
      : "";

  const innholdHtml = `<p style="margin:0 0 12px;font-size:17px;font-weight:600;">Du er invitert til ${escapeHtml(input.tittel)}!</p>
    <p style="margin:0 0 4px;"><strong>Tid:</strong> ${escapeHtml(periodeTekst)}</p>
    <p style="margin:0;"><strong>Sted:</strong> ${escapeHtml(input.stedNavn)}</p>
    ${delerHtml}
    <p style="margin:16px 0 0;">Vi gleder oss til å se deg, ${escapeHtml(input.navn)}!</p>`;

  const html = byggEpostHtml({
    forhandsvisning: `Du er invitert til ${input.tittel}`,
    innholdHtml,
    knapp: { tekst: "Meld deg på", url: input.lenke },
  });

  return { emne: `Du er invitert til ${input.tittel}`, tekst, html };
}
