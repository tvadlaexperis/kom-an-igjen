import { ForbedringsforslagForm } from "@/components/ForbedringsforslagForm";

export default function TilbakemeldingSide() {
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-5 pt-20 pb-16"
    >
      <header className="flex flex-col gap-2 text-center">
        <h1 className="text-xl font-semibold tracking-tight">Foreslå en forbedring</h1>
        <p className="text-sm text-foreground/60">
          Har du en idé til hvordan eVent kan bli bedre? Send det inn her, så havner det hos oss
          som jobber med appen.
        </p>
      </header>

      <ForbedringsforslagForm />
    </main>
  );
}
