import Link from "next/link";

export function Footer() {
  const ar = new Date().getFullYear();

  return (
    <footer className="print:hidden mt-10 bg-surface">
      <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-5 py-6 md:max-w-5xl md:flex-row md:items-start md:justify-between">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-3">
          <div className="col-span-2 flex flex-col gap-2 md:col-span-1">
            <span className="font-wordmark inline-flex items-baseline text-lg font-bold tracking-tight text-primary">
              Kom
              <span
                aria-hidden="true"
                className="mx-[0.05em] inline-block h-[0.4em] w-[0.12em] translate-x-[0.11em] translate-y-[-0.44em] rotate-45 rounded-full bg-primary"
              />
              an
            </span>
            <p className="text-sm text-foreground/60">
              Lag og del invitasjoner til arrangementer på sekunder.
            </p>
          </div>

          <nav aria-label="Om Koman" className="flex flex-col gap-2">
            <Link
              href="/om-oss"
              className="w-fit text-sm text-foreground/60 outline-none transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
            >
              Om oss
            </Link>
            <Link
              href="/presse"
              className="w-fit text-sm text-foreground/60 outline-none transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
            >
              Presse
            </Link>
          </nav>

          <nav aria-label="Tilbakemelding" className="flex flex-col gap-2">
            <Link
              href="/tilbakemelding"
              className="w-fit text-sm text-foreground/60 outline-none transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
            >
              Foreslå en forbedring
            </Link>
          </nav>
        </div>
      </div>

      <div className="border-t border-foreground/10">
        <div className="mx-auto flex w-full max-w-md flex-col gap-2 px-5 py-4 md:max-w-5xl">
          <p className="text-xs text-foreground/40">
            Ansvarsfraskrivelse: Koman er et internt verktøy under aktiv utvikling. Ingen
            betalinger behandles i tjenesten. Tekst generert av assistenten (arrangement-utkast,
            invitasjonstekster) bør alltid kvalitetssikres av arrangøren før den sendes til
            gjester.
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-foreground/40">© {ar} Koman — bygget av Experis Bergen.</p>
            <Link
              href="/internal"
              className="text-xs text-foreground/40 outline-none transition-colors hover:text-foreground/60 focus-visible:outline-2 focus-visible:outline-primary"
            >
              Developer pages
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
