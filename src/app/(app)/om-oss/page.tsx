import type { Metadata } from "next";
import { hentPresseInnhold } from "@/lib/presseInnhold";

export const metadata: Metadata = {
  title: "Om oss — Kom´an",
  description: "Historien om Kom´an.",
};

export default async function OmOssSide() {
  const innhold = await hentPresseInnhold();

  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-8 pb-16"
    >
      <header className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">Om oss</h1>
      </header>

      <div className="rounded-2xl bg-surface p-5 text-sm leading-relaxed whitespace-pre-line text-foreground/80">
        {innhold}
      </div>
    </main>
  );
}
