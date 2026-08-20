import type { Metadata } from "next";
import Link from "next/link";
import { ExperisLogo } from "@/components/ExperisLogo";
import { hentPresseInnhold } from "@/lib/presseInnhold";

export const metadata: Metadata = {
  title: "Presse — eVent",
  description: "Pressemelding: eVent og Experis inngår historisk samarbeid.",
};

export default async function PresseSide() {
  const innhold = await hentPresseInnhold();

  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-5 pt-24 pb-16"
    >
      <div className="flex items-center justify-center gap-2.5 text-primary">
        <span className="text-base font-extrabold tracking-tight">eVent</span>
        <span className="text-foreground/25" aria-hidden="true">
          |
        </span>
        <ExperisLogo className="h-5 w-auto" />
      </div>

      <div className="rounded-2xl bg-surface p-5 text-sm leading-relaxed whitespace-pre-line text-foreground/80">
        {innhold}
      </div>

      <p className="text-xs text-foreground/40">
        Om eVent: eVent er et internt verktøy bygget av og for Experis Bergen. Se{" "}
        <Link href="/om-oss" className="underline underline-offset-2">
          Om oss
        </Link>{" "}
        for mer bakgrunn.
      </p>
    </main>
  );
}
