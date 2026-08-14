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
