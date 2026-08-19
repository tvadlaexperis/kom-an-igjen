import Link from "next/link";

export function Footer() {
  const ar = new Date().getFullYear();

  return (
    <footer className="print:hidden mt-16 bg-surface">
      <div className="mx-auto grid w-full max-w-md grid-cols-2 gap-8 px-5 py-10 md:max-w-2xl md:grid-cols-4">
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
          <Link
            href="/tilbakemelding"
            className="w-fit text-sm text-foreground/60 outline-none transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
          >
            Foreslå en forbedring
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

      <div className="border-t border-foreground/10">
        <div className="mx-auto flex w-full max-w-md flex-col gap-3 px-5 py-6 md:max-w-2xl">
          <p className="text-xs text-foreground/40">
            Ansvarsfraskrivelse: eVent er et internt verktøy under aktiv utvikling. Ingen
            betalinger behandles i tjenesten. Tekst generert av assistenten (arrangement-utkast,
            invitasjonstekster) bør alltid kvalitetssikres av arrangøren før den sendes til
            gjester.
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3">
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
