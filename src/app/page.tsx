import Link from "next/link";

export default function Home() {
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-8 px-6 py-16 text-center"
    >
      <div className="flex flex-col gap-3">
        <span className="text-sm font-medium text-primary">eVent</span>
        <h1 className="text-3xl font-semibold tracking-tight text-balance">
          Lag og del invitasjonen på under to minutter
        </h1>
        <p className="text-base text-foreground/60 text-balance">
          Ett arrangement, én lenke. Gjestene svarer per delarrangement, melder
          allergier, og du har full oversikt — uten innlogging for gjestene.
        </p>
      </div>

      <Link
        href="/opprett"
        className="inline-flex h-12 w-full items-center justify-center rounded-full bg-primary px-6 font-medium text-primary-foreground shadow-sm transition-opacity active:opacity-80 sm:w-auto"
      >
        Lag arrangement
      </Link>
    </main>
  );
}
