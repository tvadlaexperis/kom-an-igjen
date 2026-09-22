import Link from "next/link";
import { IconMapPin } from "@/components/icons";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main
      id="main"
      className="mx-auto flex min-h-screen w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center"
    >
      <Logo />
      <span className="mt-2 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
        <IconMapPin className="h-7 w-7" />
      </span>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-lg font-semibold">Fant ikke siden</h1>
        <p className="text-sm text-foreground/60">
          Lenken kan være feilskrevet, eller siden finnes ikke lenger.
        </p>
      </div>
      <Link
        href="/"
        className="mt-2 inline-flex h-11 items-center justify-center rounded-full bg-primary px-5 font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80"
      >
        Til forsiden
      </Link>
    </main>
  );
}
