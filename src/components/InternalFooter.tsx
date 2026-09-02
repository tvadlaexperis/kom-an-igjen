import Link from "next/link";

export function InternalFooter() {
  const ar = new Date().getFullYear();

  return (
    <footer className="print:hidden mt-16 border-t border-foreground/10">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-6">
        <p className="text-xs text-foreground/40">© {ar} Kom´an Internal — kun for Experis Bergen.</p>
        <Link
          href="/"
          className="text-xs text-foreground/40 outline-none transition-colors hover:text-foreground/60 focus-visible:outline-2 focus-visible:outline-primary"
        >
          Tilbake til Kom´an
        </Link>
      </div>
    </footer>
  );
}
