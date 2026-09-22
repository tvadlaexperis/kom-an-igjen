import { byggEpostHtml, escapeHtml } from "@/lib/epostMal";
import { osloMidnatt, OSLO_TIDSSONE } from "@/lib/tidssone";
import type { Vaermelding } from "@/lib/vaermelding";

type Periode = { tidspunkt: Date; sluttTidspunkt: Date | null };

const dagFormat = new Intl.DateTimeFormat("nb-NO", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: OSLO_TIDSSONE,
});
const tidFormat = new Intl.DateTimeFormat("nb-NO", { hour: "2-digit", minute: "2-digit", timeZone: OSLO_TIDSSONE });

function formaterTidspunkt(dato: Date): string {
  return `${dagFormat.format(dato)} kl. ${tidFormat.format(dato)}`;
}

function formaterPeriode({ tidspunkt, sluttTidspunkt }: Periode): string {
  const start = `${dagFormat.format(tidspunkt)} kl. ${tidFormat.format(tidspunkt)}`;
  if (!sluttTidspunkt) return start;
  const sammeDag = osloMidnatt(tidspunkt).getTime() === osloMidnatt(sluttTidspunkt).getTime();
  return sammeDag
    ? `${start}–${tidFormat.format(sluttTidspunkt)}`
    : `${start} – ${dagFormat.format(sluttTidspunkt)} kl. ${tidFormat.format(sluttTidspunkt)}`;
}

// Kun klokkeslettet, til bruk i løpende tekst der datoen allerede er dekket av
// "i morgen" — samme-dag-spenn ("16:00–19:00") beholdes, flerdagers arrangement
// faller tilbake til kun starttid siden "i morgen" uansett kun dekker startdagen.
function klokkeslettTekst({ tidspunkt, sluttTidspunkt }: Periode): string {
  const start = tidFormat.format(tidspunkt);
  if (!sluttTidspunkt) return start;
  const sammeDag = osloMidnatt(tidspunkt).getTime() === osloMidnatt(sluttTidspunkt).getTime();
  return sammeDag ? `${start}–${tidFormat.format(sluttTidspunkt)}` : start;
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
  svarfrist?: Date | null;
  forslagUrl: string;
  tilbakemeldingUrl: string;
}): { emne: string; tekst: string; html: string } {
  const periodeTekst = formaterPeriode(input.periode);
  const delTekst =
    input.delarrangementNavn.length > 0
      ? `\nDette skjer:\n${input.delarrangementNavn.map((navn) => `• ${navn}`).join("\n")}\n`
      : "";
  const infotekstTekst = input.infotekst ? `\n${input.infotekst}\n` : "";
  const svarfristTekst = input.svarfrist ? `\nSvarfrist: ${formaterTidspunkt(input.svarfrist)}\n` : "";

  const tekst = `Hei ${input.navn}!

Du er invitert til ${input.tittel}!

Tid: ${periodeTekst}
Sted: ${input.stedNavn}
${delTekst}${infotekstTekst}${svarfristTekst}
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

  const svarfristHtml = input.svarfrist
    ? `<p style="margin:16px 0 0;"><strong>Svarfrist:</strong> ${escapeHtml(formaterTidspunkt(input.svarfrist))}</p>`
    : "";

  const innholdHtml = `<p style="margin:0 0 12px;font-size:17px;font-weight:600;">Du er invitert til ${escapeHtml(input.tittel)}!</p>
    <p style="margin:0 0 4px;"><strong>Tid:</strong> ${escapeHtml(periodeTekst)}</p>
    <p style="margin:0;"><strong>Sted:</strong> ${escapeHtml(input.stedNavn)}</p>
    ${delerHtml}
    ${infotekstHtml}
    ${svarfristHtml}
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

// Sendes av den daglige cron-jobben dagen før svarfristen til gjester som ennå
// ikke har svart — jf. src/app/api/cron/daglige-eposter/route.ts.
export function lagPurremailEpost(input: {
  navn: string;
  tittel: string;
  lenke: string;
  svarfrist: Date;
}): { emne: string; tekst: string; html: string } {
  const fristTekst = formaterTidspunkt(input.svarfrist);

  const tekst = `Hei ${input.navn}!

Vi har ikke hørt fra deg ennå om ${input.tittel}. Svarfristen er ${fristTekst}.

Svar her: ${input.lenke}`;

  const innholdHtml = `<p style="margin:0 0 12px;font-size:17px;font-weight:600;">Vi har ikke hørt fra deg ennå</p>
    <p style="margin:0;">Du er invitert til ${escapeHtml(input.tittel)}, men har ikke svart ennå.</p>
    <p style="margin:16px 0 0;"><strong>Svarfrist:</strong> ${escapeHtml(fristTekst)}</p>`;

  const html = byggEpostHtml({
    forhandsvisning: `Svarfrist for ${input.tittel}: ${fristTekst}`,
    innholdHtml,
    knapp: { tekst: "Svar nå", url: input.lenke },
  });

  return { emne: `Påminnelse: svar innen ${fristTekst}`, tekst, html };
}

const VÆR_TEKST: Record<Vaermelding["ikon"], string> = {
  sol: "Sol",
  sky: "Skyet",
  regn: "Regn",
};

// Sendes av den daglige cron-jobben dagen før arrangementet til alle som har
// svart "ja" — jf. src/app/api/cron/daglige-eposter/route.ts. Løpende tekst
// fremfor Tid/Sted-liste (claude.md-beslutning 2026-09-07): en enkelt "vi
// gleder oss"-setning leser varmere enn en dashbord-aktig felt-liste, og siden
// dette alltid sendes eksakt én dag før trenger vi ikke gjenta datoen — "i
// morgen" holder. Svarlenken er nå med (tidligere bevisst utelatt som "ren
// info, ikke en handling") — kostnadsfritt siden token-lenken uansett finnes
// for andre e-poster, og en tilbakeholden fotnote konkurrerer ikke visuelt.
export function lagPaminnelseEpost(input: {
  navn: string;
  tittel: string;
  stedNavn: string;
  periode: Periode;
  vaermelding: Vaermelding | null;
  antallPameldte: number;
  lenke: string;
  sjaforer: { navn: string; plasser: number }[];
  trengerSkyss: string[];
}): { emne: string; tekst: string; html: string } {
  const klokkeslett = klokkeslettTekst(input.periode);
  const vaerTekst = input.vaermelding
    ? `${VÆR_TEKST[input.vaermelding.ikon].toLowerCase()} og ${input.vaermelding.minGrader}–${input.vaermelding.maxGrader}°`
    : null;
  const antallTekst =
    input.antallPameldte <= 1 ? "Du blir dessverre alene så langt — men flere kan fortsatt svare!" : `Vi blir ${input.antallPameldte} stykker!`;
  const kartUrl = `https://maps.google.com/?q=${encodeURIComponent(input.stedNavn)}`;

  const kjoringLinjer: string[] = [];
  if (input.sjaforer.length > 0) {
    kjoringLinjer.push(
      `Sjåfører med ledig plass: ${input.sjaforer.map((s) => `${s.navn} (${s.plasser} plass${s.plasser === 1 ? "" : "er"})`).join(", ")}`,
    );
  }
  if (input.trengerSkyss.length > 0) {
    kjoringLinjer.push(`Trenger skyss: ${input.trengerSkyss.join(", ")}`);
  }

  const tekst = `Hei ${input.navn}!

Vi gleder oss til å se deg klokken ${klokkeslett} i morgen på ${input.tittel}! Stedet er ${input.stedNavn} (${kartUrl})${vaerTekst ? `, det er meldt ${vaerTekst}` : ""}. ${antallTekst}
${kjoringLinjer.length > 0 ? `\n${kjoringLinjer.join("\n")}\n` : ""}
Se eller endre svaret ditt: ${input.lenke}

Vi sees!`;

  const kjoringHtml =
    kjoringLinjer.length > 0
      ? `<p style="margin:16px 0 4px;font-weight:600;">Kjøring:</p>
         <ul style="margin:0;padding-left:20px;">${kjoringLinjer.map((linje) => `<li>${escapeHtml(linje)}</li>`).join("")}</ul>`
      : "";

  const innholdHtml = `<p style="margin:0 0 12px;font-size:17px;font-weight:600;">Vi gleder oss til å se deg i morgen!</p>
    <p style="margin:0 0 16px;line-height:1.5;">Klokken ${escapeHtml(klokkeslett)} på <a href="${kartUrl}" style="color:inherit;text-decoration:underline;">${escapeHtml(input.stedNavn)}</a>${vaerTekst ? `, det er meldt ${escapeHtml(vaerTekst)}` : ""}. ${escapeHtml(antallTekst)}</p>
    ${kjoringHtml}
    <p style="margin:16px 0 0;">Vi sees, ${escapeHtml(input.navn)}!</p>
    <p style="margin:16px 0 0;font-size:13px;"><a href="${escapeHtml(input.lenke)}" style="color:inherit;">Se eller endre svaret ditt</a></p>`;

  const html = byggEpostHtml({
    forhandsvisning: `Vi sees i morgen på ${input.tittel}!`,
    innholdHtml,
  });

  return { emne: `Vi gleder oss til i morgen: ${input.tittel}`, tekst, html };
}
