import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-lg font-semibold">Fant ikke arrangementet</h1>
      <p className="text-sm text-foreground/60">
        Lenken kan være feilskrevet, eller arrangementet finnes ikke lenger.
      </p>
      <Link href="/" className="mt-2 text-sm font-medium text-primary">
        Til forsiden
      </Link>
    </main>
  );
}
