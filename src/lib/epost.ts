import { Resend } from "resend";
import { loggHendelse } from "@/lib/helsesjekk";

type SendEpostInput = {
  til: string;
  emne: string;
  tekst: string;
  html?: string;
};

type SendEpostResultat = { ok: true } | { ok: false; feil: string };

let resendKlient: Resend | null = null;

function klient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  if (!resendKlient) resendKlient = new Resend(apiKey);
  return resendKlient;
}

function avsender(): string {
  const domene = process.env.RESEND_EMAIL_DOMAIN;
  return domene ? `Kom´an <invitasjon@${domene}>` : "Kom´an <onboarding@resend.dev>";
}

export async function sendEpost({ til, emne, tekst, html }: SendEpostInput): Promise<SendEpostResultat> {
  const resend = klient();
  if (!resend) {
    const feil = "RESEND_API_KEY mangler — e-post ikke sendt";
    await loggHendelse("epost", feil, { til });
    return { ok: false, feil };
  }

  try {
    const { error } = await resend.emails.send({
      from: avsender(),
      to: [til],
      subject: emne,
      text: tekst,
      ...(html ? { html } : {}),
    });
    if (error) {
      await loggHendelse("epost", error.message, { til });
      return { ok: false, feil: error.message };
    }
    return { ok: true };
  } catch (err) {
    const feil = err instanceof Error ? err.message : "Ukjent feil";
    await loggHendelse("epost", feil, { til });
    return { ok: false, feil };
  }
}
