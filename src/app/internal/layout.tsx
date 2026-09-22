import { and, ne } from "drizzle-orm";
import type { Metadata } from "next";
import { db } from "@/db";
import { forbedringsforslag } from "@/db/schema";
import { InternalFooter } from "@/components/InternalFooter";
import { InternalHeader } from "@/components/InternalHeader";
import { InternalLoggInnForm } from "@/components/InternalLoggInnForm";
import { harInternalSesjon, hentInternalEpost } from "@/lib/internalSesjon";

export const metadata: Metadata = {
  title: "Kom´an Internal",
  description: "Utviklerdashbord for Kom´an — status, logg og organisasjoner.",
  appleWebApp: {
    title: "Kom´an Internal",
  },
};

export default async function InternalLayout({ children }: { children: React.ReactNode }) {
  const innlogget = await harInternalSesjon();

  if (!innlogget) {
    return (
      <main
        id="main"
        className="mx-auto flex min-h-screen w-full max-w-md flex-1 flex-col justify-center gap-6 px-5 py-10"
      >
        <InternalLoggInnForm />
      </main>
    );
  }

  const [apneForslag, epost] = await Promise.all([
    db
      .select({ id: forbedringsforslag.id })
      .from(forbedringsforslag)
      .where(and(ne(forbedringsforslag.status, "ferdig"), ne(forbedringsforslag.status, "forkastet"))),
    hentInternalEpost(),
  ]);

  return (
    <div className="flex min-h-screen flex-1 flex-col">
      <InternalHeader antallApneForslag={apneForslag.length} epost={epost} />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
        {children}
      </main>
      <InternalFooter />
    </div>
  );
}
