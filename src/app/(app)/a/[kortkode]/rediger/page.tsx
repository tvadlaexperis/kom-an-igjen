import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { arrangementer, delarrangementer, organisasjoner } from "@/db/schema";
import { OrgLoggInnForm } from "@/components/OrgLoggInnForm";
import { RedigerForm } from "@/components/RedigerForm";
import { harOrgSesjon } from "@/lib/orgSesjon";

type Props = { params: Promise<{ kortkode: string }> };

// Egen harOrgSesjon-sjekk her (ikke bare i layout.tsx), jf. sikkerhetsmerknaden i
// layout.tsx — en visnings-gate i layout hindrer ikke at denne siden selv lekker data
// via RSC-payloaden hvis den ikke også gater sin egen datainnhenting.
export default async function RedigerPage({ params }: Props) {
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
    return <OrgLoggInnForm orgSlug={organisasjon.slug} orgNavn={organisasjon.navn} neste={`/a/${kortkode}/rediger`} />;
  }

  const deler = await db.select().from(delarrangementer).where(eq(delarrangementer.arrangementId, arrangement.id));

  return (
    <RedigerForm
      arrangementId={arrangement.id}
      kortkode={kortkode}
      tittel={arrangement.tittel}
      tidspunkt={arrangement.tidspunkt}
      sluttTidspunkt={arrangement.sluttTidspunkt}
      stedNavn={arrangement.stedNavn}
      infotekst={arrangement.infotekst}
      allergener={arrangement.allergener}
      sporOmKjoring={arrangement.sporOmKjoring}
      deler={deler}
    />
  );
}
