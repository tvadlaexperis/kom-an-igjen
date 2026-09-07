"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { internNyheter, manedensAnsatt } from "@/db/schema";
import { nyId } from "@/lib/id";
import { erTillattEpost } from "@/lib/internalAllowlist";
import { lagMagicLinkToken } from "@/lib/internalMagicLink";
import { harInternalSesjon, slettInternalSesjon } from "@/lib/internalSesjon";
import { sendEpost } from "@/lib/epost";
import { byggEpostHtml, escapeHtml } from "@/lib/epostMal";

export type MagicLinkState = { melding?: string };

const NOYTRAL_MELDING = "Sjekk e-posten din for en innloggingslenke.";
const COOLDOWN_MS = 60 * 1000;

// Modul-scoped, ikke en DB-tabell — bevisst for en 3-persons allowlist, jf. planen.
const sisteForespoersel = new Map<string, number>();

export async function bePomMagicLink(
  _prevState: MagicLinkState,
  formData: FormData,
): Promise<MagicLinkState> {
  const epost = String(formData.get("epost") ?? "").trim().toLowerCase();
  if (!epost || !epost.includes("@")) return { melding: "Skriv inn en gyldig e-postadresse." };

  const sisteTid = sisteForespoersel.get(epost);
  if (sisteTid && Date.now() - sisteTid < COOLDOWN_MS) {
    return { melding: NOYTRAL_MELDING };
  }
  sisteForespoersel.set(epost, Date.now());

  // Samme nøytrale svar uansett allowlist-status — unngår at skjemaet kan
  // brukes til å liste ut hvem som faktisk har tilgang.
  if (erTillattEpost(epost)) {
    const host = (await headers()).get("host");
    const protokoll = host?.startsWith("localhost") ? "http" : "https";
    const lenke = `${protokoll}://${host}/internal/magic-link?token=${lagMagicLinkToken(epost)}`;

    await sendEpost({
      til: epost,
      emne: "Innloggingslenke til Kom´an Internal",
      tekst: `Klikk for å logge inn på Kom´an Internal:\n\n${lenke}\n\nLenken er gyldig i 15 minutter. Ba du ikke om denne, kan du se bort fra e-posten.`,
      html: byggEpostHtml({
        forhandsvisning: "Logg inn på Kom´an Internal",
        innholdHtml: `<p style="margin:0 0 8px;font-size:17px;font-weight:600;">Logg inn på Kom´an Internal</p>
          <p style="margin:0;">Klikk knappen under for å logge inn. Lenken er gyldig i 15 minutter — ba du ikke om denne, kan du se bort fra e-posten.</p>`,
        knapp: { tekst: "Logg inn", url: lenke },
      }),
    });
  }

  return { melding: NOYTRAL_MELDING };
}

export type InnloggingsHjelpState = { melding?: string };

const HJELP_MELDING = "Takk! Vi har fått beskjed og tar kontakt.";

// Varsler INTERNAL_ADMIN_EPOST om at noen har problemer med å logge inn.
// Adressen leses KUN her, server-side, og går aldri inn i denne actionens
// returverdi eller noen props til en klient-komponent — den kan derfor ikke
// havne i JS-bundlen eller nettverksfanen, i motsetning til om den hadde
// vært en klient-synlig konstant. Bevisst en @me.com-adresse, ikke
// @no.experis.com — se begrunnelse i src/lib/internalAllowlist.ts.
export async function bePomInnloggingsHjelp(
  _prevState: InnloggingsHjelpState,
  formData: FormData,
): Promise<InnloggingsHjelpState> {
  const epost = String(formData.get("epost") ?? "").trim().toLowerCase();
  const beskrivelse = String(formData.get("beskrivelse") ?? "").trim();
  if (!epost || !epost.includes("@")) return { melding: "Skriv inn en gyldig e-postadresse." };
  if (!beskrivelse) return { melding: "Beskriv kort hva som skjer." };

  const noekkel = `hjelp:${epost}`;
  const sisteTid = sisteForespoersel.get(noekkel);
  if (sisteTid && Date.now() - sisteTid < COOLDOWN_MS) {
    return { melding: HJELP_MELDING };
  }
  sisteForespoersel.set(noekkel, Date.now());

  const adminEpost = process.env.INTERNAL_ADMIN_EPOST;
  if (adminEpost) {
    await sendEpost({
      til: adminEpost,
      emne: "Noen har problemer med å logge inn på Kom´an Internal",
      tekst: `${epost} får ikke logget inn på Kom´an Internal.\n\nBeskrivelse:\n${beskrivelse}`,
      html: byggEpostHtml({
        forhandsvisning: "Noen har problemer med å logge inn på Kom´an Internal",
        innholdHtml: `<p style="margin:0 0 8px;font-size:17px;font-weight:600;">Problemer med innlogging</p>
          <p style="margin:0;"><strong>${escapeHtml(epost)}</strong> får ikke logget inn på Kom´an Internal.</p>
          <p style="margin:12px 0 0;white-space:pre-line;">${escapeHtml(beskrivelse)}</p>`,
      }),
    });
  }

  return { melding: HJELP_MELDING };
}

export async function loggUtInternal(): Promise<void> {
  await slettInternalSesjon();
  redirect("/internal");
}

export type ManedensAnsattState = { melding?: string; feil?: string };

export async function settManedensAnsatt(
  _prevState: ManedensAnsattState,
  formData: FormData,
): Promise<ManedensAnsattState> {
  if (!(await harInternalSesjon())) return { feil: "Ikke tilgang." };

  const navn = String(formData.get("navn") ?? "").trim();
  const begrunnelse = String(formData.get("begrunnelse") ?? "").trim();
  if (!navn) return { feil: "Navn er påkrevd." };

  await db.insert(manedensAnsatt).values({
    id: nyId(),
    navn,
    begrunnelse: begrunnelse || null,
  });

  revalidatePath("/internal");
  return { melding: "Månedens ansatt er oppdatert." };
}

export type NyhetState = { melding?: string; feil?: string };

export async function leggTilNyhet(_prevState: NyhetState, formData: FormData): Promise<NyhetState> {
  if (!(await harInternalSesjon())) return { feil: "Ikke tilgang." };

  const tittel = String(formData.get("tittel") ?? "").trim();
  const tekst = String(formData.get("tekst") ?? "").trim();
  if (!tittel || !tekst) return { feil: "Tittel og tekst er påkrevd." };

  await db.insert(internNyheter).values({ id: nyId(), tittel, tekst });

  revalidatePath("/internal");
  return { melding: "Nyhet lagt til." };
}
