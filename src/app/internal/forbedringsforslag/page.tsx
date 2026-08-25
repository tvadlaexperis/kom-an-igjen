import { desc } from "drizzle-orm";
import { db } from "@/db";
import { forbedringsforslag } from "@/db/schema";
import { ForbedringsforslagTavle } from "@/components/ForbedringsforslagTavle";
import { MobilTilbakeTil } from "@/components/MobilTilbakeTil";
import { hentInternalBrukere } from "@/lib/internalBruker";

export default async function ForbedringsforslagOversikt() {
  const alle = await db
    .select()
    .from(forbedringsforslag)
    .orderBy(desc(forbedringsforslag.opprettet));

  return (
    <div className="flex flex-col gap-6">
      <MobilTilbakeTil href="/internal" />
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Forbedringsforslag</h1>
        <p className="mt-1 text-sm text-foreground/60">Dra et kort til riktig kolonne, eller bruk knappene på kortet.</p>
      </div>
      <ForbedringsforslagTavle alle={alle} brukere={hentInternalBrukere()} />
    </div>
  );
}
