import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { db } from "@/db";
import { arrangementer } from "@/db/schema";
import { ArrangorFaneNav } from "@/components/ArrangorFaneNav";
import { MobilTilbakeTil } from "@/components/MobilTilbakeTil";
import { harOrgSesjon } from "@/lib/orgSesjon";

type Props = { children: ReactNode; params: Promise<{ kortkode: string }> };

export default async function ArrangorLayout({ children, params }: Props) {
  const { kortkode } = await params;

  const rader = await db
    .select({ tittel: arrangementer.tittel, organisasjonId: arrangementer.organisasjonId })
    .from(arrangementer)
    .where(eq(arrangementer.kortkode, kortkode))
    .limit(1);
  const arrangement = rader[0];
  if (!arrangement) notFound();

  // Kun for å vise/skjule fane-navet riktig — INGEN sikkerhetsgate. Hver side under
  // denne layouten gjør sin egen uavhengige harOrgSesjon-sjekk før den henter noe
  // sensitivt, jf. CLAUDE.md 2026-08-20-lærdommen om at en betinget {children}-visning
  // i en layout ikke hindrer at en nøstet Server Component likevel kjører server-side
  // og lekker via RSC-payloaden.
  const innlogget = await harOrgSesjon(arrangement.organisasjonId);

  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-16 md:max-w-5xl"
    >
      <MobilTilbakeTil href={`/a/${kortkode}`} />
      <header className="flex flex-col gap-3">
        <h1 className="text-xl font-semibold tracking-tight">{arrangement.tittel}</h1>
        {innlogget && <ArrangorFaneNav kortkode={kortkode} />}
      </header>
      {children}
    </main>
  );
}
