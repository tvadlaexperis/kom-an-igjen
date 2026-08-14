import type { Metadata } from "next";
import { OpprettForm } from "@/components/OpprettForm";

export const metadata: Metadata = {
  title: "Opprett arrangement — eVent",
};

export default function OpprettPage() {
  return (
    <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-20 pb-10">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Opprett arrangement</h1>
        <p className="mt-1 text-sm text-foreground/60">
          Fyll ut det du vet nå — du kan endre alt senere fra arrangørsiden.
        </p>
      </header>
      <OpprettForm />
    </main>
  );
}
