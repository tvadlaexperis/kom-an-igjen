import Link from "next/link";

export function Footer() {
  const ar = new Date().getFullYear();

  return (
    <footer className="print:hidden mt-10 bg-surface">
      <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-5 py-6 md:max-w-5xl md:flex-row md:items-start md:justify-between">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-3">
          <div className="col-span-2 flex flex-col gap-2 md:col-span-1">
            <span className="text-lg font-extrabold tracking-tight text-primary">eVent</span>
            <p className="text-sm text-foreground/60">
              Lag og del invitasjoner til arrangementer på sekunder.
            </p>
          </div>

          <nav aria-label="Om eVent" className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold">Om</h2>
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

          <nav aria-label="Kontakt" className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold">Kontakt oss</h2>
            <a
              href="mailto:hei@event.no"
              className="w-fit text-sm text-foreground/60 outline-none transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
            >
              hei@event.no
            </a>
          </nav>
        </div>

        <Link
          href="/tilbakemelding"
          className="glass-30 inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-primary/10 px-4 text-sm font-medium text-primary outline-none transition-colors hover:bg-primary-hover/15 focus-visible:outline-2 focus-visible:outline-primary active:bg-primary-hover/25"
        >
          Foreslå en forbedring
        </Link>
      </div>

      <div className="border-t border-foreground/10">
        <div className="mx-auto flex w-full max-w-md flex-col gap-2 px-5 py-4 md:max-w-5xl">
          <p className="text-xs text-foreground/40">
            Ansvarsfraskrivelse: eVent er et internt verktøy under aktiv utvikling. Ingen
            betalinger behandles i tjenesten. Tekst generert av assistenten (arrangement-utkast,
            invitasjonstekster) bør alltid kvalitetssikres av arrangøren før den sendes til
            gjester.
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-foreground/40">© {ar} eVent — bygget av Experis Bergen.</p>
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
