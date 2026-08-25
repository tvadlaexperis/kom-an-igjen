import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { organisasjoner } from "@/db/schema";
import { QrGenerator } from "@/components/QrGenerator";
import { MobilTilbakeTil } from "@/components/MobilTilbakeTil";

type Props = { params: Promise<{ orgSlug: string }> };

export default async function QrSide({ params }: Props) {
  const { orgSlug } = await params;

  const rader = await db
    .select({ navn: organisasjoner.navn })
    .from(organisasjoner)
    .where(eq(organisasjoner.slug, orgSlug))
    .limit(1);
  const organisasjon = rader[0];
  if (!organisasjon) notFound();

  const host = (await headers()).get("host");
  const protokoll = host?.startsWith("localhost") ? "http" : "https";
  const standardUrl = `${protokoll}://${host}/${orgSlug}/forslag`;

  return (
    <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-16 print:max-w-none print:p-0">
      <MobilTilbakeTil href={`/${orgSlug}`} />
      <header className="print:hidden flex flex-col gap-2 text-center">
        <h1 className="text-xl font-semibold tracking-tight">QR-kode</h1>
        <p className="text-sm text-foreground/60">
          Lag en QR-kode og en printklar plakat for {organisasjon.navn}.
        </p>
      </header>

      <QrGenerator standardUrl={standardUrl} orgNavn={organisasjon.navn} />
    </main>
  );
}
