import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { arrangementer, delarrangementer, organisasjoner } from "@/db/schema";
import { InvitasjonsInnhold } from "@/components/InvitasjonsInnhold";
import { OrgLoggInnForm } from "@/components/OrgLoggInnForm";
import { geokodeAdresse } from "@/lib/geokoding";
import { harOrgSesjon } from "@/lib/orgSesjon";
import { hentVaermelding } from "@/lib/vaermelding";

type Props = { params: Promise<{ kortkode: string }> };

// Statisk forhåndsvisning av gjeste-visningen — bevisst UTEN RsvpSkjema/SupportChat,
// jf. Fase 3-planen: en fungerende innsendbar RSVP-widget her ville risikert å
// forurense ekte svar-data. Egen harOrgSesjon-sjekk her (ikke bare i layout.tsx),
// jf. sikkerhetsmerknaden i layout.tsx.
export default async function ForhandsvisningPage({ params }: Props) {
  const { kortkode } = await params;

  const rader = await db
    .select({ arrangement: arrangementer, organisasjon: organisasjoner })
    .from(arrangementer)
    .innerJoin(organisasjoner, eq(arrangementer.organisasjonId, organisasjoner.id))
    .where(eq(arrangementer.kortkode, kortkode))
    .limit(1);
  const rad = rader[0];
  if (!rad) notFound();
  const { arrangement, organisasjon } = rad;

  const innlogget = await harOrgSesjon(organisasjon.id);
  if (!innlogget) {
    return <OrgLoggInnForm orgSlug={organisasjon.slug} orgNavn={organisasjon.navn} neste={`/a/${kortkode}/forhandsvisning`} />;
  }

  const deler = await db.select().from(delarrangementer).where(eq(delarrangementer.arrangementId, arrangement.id));
  const koordinat = await geokodeAdresse(arrangement.stedNavn);
  const vaer = koordinat ? await hentVaermelding(koordinat, arrangement.tidspunkt) : null;

  return (
    <InvitasjonsInnhold kortkode={kortkode} arrangement={arrangement} deler={deler} koordinat={koordinat} vaer={vaer} />
  );
}
