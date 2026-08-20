"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { arrangementer, delarrangementer, personer } from "@/db/schema";
import { harOrgSesjon } from "@/lib/orgSesjon";
import { lagPersonToken } from "@/lib/personToken";
import { lagPersonligInvitasjonsepost } from "@/lib/invitasjonstekst";
import { sendEpost } from "@/lib/epost";

export async function godkjennPerson(kortkode: string, personId: string) {
  const rader = await db
    .select({ organisasjonId: arrangementer.organisasjonId })
    .from(arrangementer)
    .where(eq(arrangementer.kortkode, kortkode))
    .limit(1);
  const arrangement = rader[0];
  if (!arrangement || !(await harOrgSesjon(arrangement.organisasjonId))) {
    throw new Error("Ikke tilgang.");
  }

  await db.update(personer).set({ verified: true }).where(eq(personer.id, personId));
  revalidatePath(`/a/${kortkode}`);
}

export type SendInvitasjonerState = { sendt: number; feilet: number; feilmelding?: string } | null;

export async function sendInvitasjoner(
  kortkode: string,
  _prevState: SendInvitasjonerState,
  formData: FormData,
): Promise<SendInvitasjonerState> {
  const personIds = formData.getAll("personId").map(String);
  if (personIds.length === 0) return { sendt: 0, feilet: 0, feilmelding: "Velg minst én mottaker." };

  const arrangementRader = await db
    .select()
    .from(arrangementer)
    .where(eq(arrangementer.kortkode, kortkode))
    .limit(1);
  const arrangement = arrangementRader[0];
  if (!arrangement) return { sendt: 0, feilet: 0, feilmelding: "Fant ikke arrangementet." };

  const innlogget = await harOrgSesjon(arrangement.organisasjonId);
  if (!innlogget) return { sendt: 0, feilet: 0, feilmelding: "Ikke innlogget." };

  const deler = await db
    .select({ navn: delarrangementer.navn })
    .from(delarrangementer)
    .where(eq(delarrangementer.arrangementId, arrangement.id));

  const host = (await headers()).get("host");
  const protokoll = host?.startsWith("localhost") ? "http" : "https";

  let sendt = 0;
  let feilet = 0;

  for (const personId of personIds) {
    const personRader = await db
      .select({ id: personer.id, navn: personer.navn, epost: personer.epost, organisasjonId: personer.organisasjonId })
      .from(personer)
      .where(eq(personer.id, personId))
      .limit(1);
    const person = personRader[0];
    if (!person || person.organisasjonId !== arrangement.organisasjonId || !person.epost) {
      feilet++;
      continue;
    }

    const lenke = `${protokoll}://${host}/i/${kortkode}?p=${lagPersonToken(person.id)}`;
    const { emne, tekst, html } = lagPersonligInvitasjonsepost({
      navn: person.navn,
      tittel: arrangement.tittel,
      stedNavn: arrangement.stedNavn,
      lenke,
      periode: { tidspunkt: arrangement.tidspunkt, sluttTidspunkt: arrangement.sluttTidspunkt },
      delarrangementNavn: deler.map((d) => d.navn),
    });

    const resultat = await sendEpost({ til: person.epost, emne, tekst, html });
    if (resultat.ok) sendt++;
    else feilet++;
  }

  return { sendt, feilet };
}
