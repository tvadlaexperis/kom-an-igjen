"use server";

import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { arrangementer, delarrangementer, organisasjoner, personer } from "@/db/schema";
import { harOrgSesjon } from "@/lib/orgSesjon";
import { lagPersonToken } from "@/lib/personToken";
import { lagGodkjentEpost, lagPersonligInvitasjonsepost } from "@/lib/invitasjonstekst";
import { sendEpost } from "@/lib/epost";

export async function godkjennPerson(kortkode: string, personId: string) {
  const rader = await db
    .select({ organisasjonId: arrangementer.organisasjonId, tittel: arrangementer.tittel })
    .from(arrangementer)
    .where(eq(arrangementer.kortkode, kortkode))
    .limit(1);
  const arrangement = rader[0];
  if (!arrangement || !(await harOrgSesjon(arrangement.organisasjonId))) {
    throw new Error("Ikke tilgang.");
  }

  const personRader = await db
    .select({ navn: personer.navn, epost: personer.epost })
    .from(personer)
    .where(and(eq(personer.id, personId), eq(personer.organisasjonId, arrangement.organisasjonId)))
    .limit(1);
  const person = personRader[0];

  // Personer hører til Organisasjon, ikke Arrangement — uten organisasjonId-sjekken her
  // kunne en innlogget admin i én org godkjenne en vilkårlig person i en annen org.
  await db
    .update(personer)
    .set({ verified: true })
    .where(and(eq(personer.id, personId), eq(personer.organisasjonId, arrangement.organisasjonId)));
  revalidatePath(`/a/${kortkode}`);

  if (person?.epost) {
    const host = (await headers()).get("host");
    const protokoll = host?.startsWith("localhost") ? "http" : "https";
    const lenke = `${protokoll}://${host}/i/${kortkode}?p=${lagPersonToken(personId)}`;
    const { emne, tekst, html } = lagGodkjentEpost({ navn: person.navn, tittel: arrangement.tittel, lenke });
    await sendEpost({ til: person.epost, emne, tekst, html });
  }
}

export async function avvisPerson(kortkode: string, personId: string) {
  const rader = await db
    .select({ organisasjonId: arrangementer.organisasjonId })
    .from(arrangementer)
    .where(eq(arrangementer.kortkode, kortkode))
    .limit(1);
  const arrangement = rader[0];
  if (!arrangement || !(await harOrgSesjon(arrangement.organisasjonId))) {
    throw new Error("Ikke tilgang.");
  }

  // Kun uverifiserte personer kan avvises herfra — en godkjent gjest slettes
  // aldri ved et uhell via denne knappen.
  await db
    .delete(personer)
    .where(
      and(
        eq(personer.id, personId),
        eq(personer.organisasjonId, arrangement.organisasjonId),
        eq(personer.verified, false),
      ),
    );
  revalidatePath(`/a/${kortkode}`);
}

type ArrangementForEpost = {
  organisasjonId: string;
  kortkode: string;
  tittel: string;
  stedNavn: string;
  tidspunkt: Date;
  sluttTidspunkt: Date | null;
  infotekst: string | null;
};

// Delt av både bulk-sending (sendInvitasjoner) og enkelt-resending
// (sendEnkeltInvitasjon) — selve e-postsendingen til én person.
async function sendInvitasjonTilPerson(
  arrangement: ArrangementForEpost,
  personId: string,
  delerNavn: string[],
  protokoll: string,
  host: string | null,
): Promise<boolean> {
  const personRader = await db
    .select({ id: personer.id, navn: personer.navn, epost: personer.epost, organisasjonId: personer.organisasjonId })
    .from(personer)
    .where(eq(personer.id, personId))
    .limit(1);
  const person = personRader[0];
  if (!person || person.organisasjonId !== arrangement.organisasjonId || !person.epost) return false;

  const orgRader = await db
    .select({ slug: organisasjoner.slug })
    .from(organisasjoner)
    .where(eq(organisasjoner.id, arrangement.organisasjonId))
    .limit(1);
  const orgSlug = orgRader[0]?.slug;

  const lenke = `${protokoll}://${host}/i/${arrangement.kortkode}?p=${lagPersonToken(person.id)}`;
  const { emne, tekst, html } = lagPersonligInvitasjonsepost({
    navn: person.navn,
    tittel: arrangement.tittel,
    stedNavn: arrangement.stedNavn,
    lenke,
    periode: { tidspunkt: arrangement.tidspunkt, sluttTidspunkt: arrangement.sluttTidspunkt },
    delarrangementNavn: delerNavn,
    infotekst: arrangement.infotekst,
    forslagUrl: `${protokoll}://${host}/${orgSlug}/forslag`,
    tilbakemeldingUrl: `${protokoll}://${host}/tilbakemelding`,
  });

  const resultat = await sendEpost({ til: person.epost, emne, tekst, html });
  return resultat.ok;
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
  const delerNavn = deler.map((d) => d.navn);

  let sendt = 0;
  let feilet = 0;

  for (const personId of personIds) {
    const ok = await sendInvitasjonTilPerson(arrangement, personId, delerNavn, protokoll, host);
    if (ok) sendt++;
    else feilet++;
  }

  return { sendt, feilet };
}

export async function sendEnkeltInvitasjon(kortkode: string, personId: string): Promise<{ ok: boolean }> {
  const arrangementRader = await db
    .select()
    .from(arrangementer)
    .where(eq(arrangementer.kortkode, kortkode))
    .limit(1);
  const arrangement = arrangementRader[0];
  if (!arrangement || !(await harOrgSesjon(arrangement.organisasjonId))) return { ok: false };

  const deler = await db
    .select({ navn: delarrangementer.navn })
    .from(delarrangementer)
    .where(eq(delarrangementer.arrangementId, arrangement.id));

  const host = (await headers()).get("host");
  const protokoll = host?.startsWith("localhost") ? "http" : "https";

  const ok = await sendInvitasjonTilPerson(
    arrangement,
    personId,
    deler.map((d) => d.navn),
    protokoll,
    host,
  );
  return { ok };
}
