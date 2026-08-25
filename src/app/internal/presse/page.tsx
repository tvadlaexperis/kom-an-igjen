import { PresseEditor } from "@/components/PresseEditor";
import { MobilTilbakeTil } from "@/components/MobilTilbakeTil";
import { hentPresseInnhold } from "@/lib/presseInnhold";

export default async function PresseAdmin() {
  const innhold = await hentPresseInnhold();

  return (
    <div className="flex flex-col gap-6">
      <MobilTilbakeTil href="/internal" />
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Presse</h1>
        <p className="mt-1 text-sm text-foreground/60">
          Redigerer hele innholdet på den offentlige /presse-siden. Vises som fritekst med bevarte avsnitt.
        </p>
      </div>
      <PresseEditor innhold={innhold} />
    </div>
  );
}
