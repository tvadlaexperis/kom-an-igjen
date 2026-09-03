import Link from "next/link";
import { ExperisLogo } from "@/components/ExperisLogo";
import { AnmeldelserBanner } from "@/components/AnmeldelserBanner";

export default function Home() {
  return (
    <main id="main" className="flex w-full flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-8 px-6 py-16 text-center">
        <div className="flex items-center gap-2.5 text-primary">
          <span className="font-wordmark inline-flex items-baseline text-sm font-bold tracking-tight">
            Kom
            <span
              aria-hidden="true"
              className="mx-[0.05em] inline-block h-[0.4em] w-[0.12em] translate-x-[0.11em] translate-y-[-0.44em] rotate-45 rounded-full bg-primary"
            />
            an
          </span>
          <span className="text-foreground/25" aria-hidden="true">
            |
          </span>
          <ExperisLogo className="h-4 w-auto" />
        </div>

        <div className="flex flex-col gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-balance">
            Lag og del invitasjoner på under to minutter
          </h1>
          <p className="text-sm text-foreground/60 text-balance">
            Ett arrangement, én lenke. Gjestene svarer per programpost, melder
            allergier, og du har full oversikt — uten innlogging for gjestene.
          </p>
        </div>

        <div className="flex flex-col items-center gap-3">
          <Link
            href="/experis-bergen/opprett"
            className="inline-flex h-12 w-full items-center justify-center rounded-full bg-primary px-6 font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80 sm:w-auto"
          >
            Lag arrangement
          </Link>
          <Link
            href="/experis-bergen"
            className="rounded-md text-sm font-medium text-foreground/60 outline-none transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
          >
            Mine arrangementer
          </Link>
        </div>
      </div>

      <AnmeldelserBanner />
    </main>
  );
}
