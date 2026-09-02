import { eq } from "drizzle-orm";
import { db } from "@/db";
import { organisasjoner, personer } from "@/db/schema";
import { lagPersonligInvitasjonsepost } from "@/lib/invitasjonstekst";
import { lagPersonToken } from "@/lib/personToken";
import { sendEpost } from "@/lib/epost";

export type ArrangementForEpost = {
  organisasjonId: string;
  kortkode: string;
  tittel: string;
  stedNavn: string;
  tidspunkt: Date;
  sluttTidspunkt: Date | null;
  infotekst: string | null;
  svarfrist: Date | null;
};

// Delt av bulk-sending ved opprettelse (opprettArrangement), bulk-sending fra
// arrangørsiden (sendInvitasjoner) og enkelt-resending (sendEnkeltInvitasjon)
// — selve e-postsendingen til én person.
export async function sendInvitasjonTilPerson(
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
    svarfrist: arrangement.svarfrist,
    forslagUrl: `${protokoll}://${host}/${orgSlug}/forslag`,
    tilbakemeldingUrl: `${protokoll}://${host}/tilbakemelding`,
  });

  const resultat = await sendEpost({ til: person.epost, emne, tekst, html });
  return resultat.ok;
}
