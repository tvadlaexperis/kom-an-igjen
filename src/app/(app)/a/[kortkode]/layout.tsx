import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { db } from "@/db";
import { arrangementer, organisasjoner } from "@/db/schema";
import { MobilTilbakeTil } from "@/components/MobilTilbakeTil";

type Props = { children: ReactNode; params: Promise<{ kortkode: string }> };

export default async function ArrangorLayout({ children, params }: Props) {
  const { kortkode } = await params;

  const rader = await db
    .select({ tittel: arrangementer.tittel, orgSlug: organisasjoner.slug })
    .from(arrangementer)
    .innerJoin(organisasjoner, eq(arrangementer.organisasjonId, organisasjoner.id))
    .where(eq(arrangementer.kortkode, kortkode))
    .limit(1);
  const arrangement = rader[0];
  if (!arrangement) notFound();

  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-16 md:max-w-5xl"
    >
      <MobilTilbakeTil href={`/${arrangement.orgSlug}`} />
      <header className="flex flex-col gap-3">
        <h1 className="text-xl font-semibold tracking-tight">{arrangement.tittel}</h1>
      </header>
      {children}
    </main>
  );
}
