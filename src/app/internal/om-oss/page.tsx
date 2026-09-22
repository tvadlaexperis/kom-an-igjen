import { PresseEditor } from "@/components/PresseEditor";
import { hentPresseInnhold } from "@/lib/presseInnhold";

export default async function OmOssAdmin() {
  const innhold = await hentPresseInnhold();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Presse</h1>
        <p className="mt-1 text-sm text-foreground/60">
          Redigerer hele innholdet på den offentlige /om-oss-siden. Vises som fritekst med bevarte avsnitt.
        </p>
      </div>
      <PresseEditor innhold={innhold} />
    </div>
  );
}
