"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { IconAlertTriangle } from "@/components/icons";

export default function OpprettError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const params = useParams<{ orgSlug: string }>();
  const orgSlug = params?.orgSlug;

  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center"
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
        <IconAlertTriangle className="h-7 w-7" />
      </span>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-lg font-semibold">Mistet kontakten med nettverket</h1>
        <p className="text-sm text-foreground/60">
          Dette skjer ofte hvis mobilen la appen i bakgrunnen midt i innsendingen.
          Arrangementet kan faktisk ha blitt opprettet selv om du fikk denne
          meldingen — sjekk oversikten før du prøver på nytt, så unngår du å
          opprette det to ganger.
        </p>
      </div>
      {orgSlug ? (
        <Link
          href={`/${orgSlug}`}
          className="mt-2 inline-flex h-11 items-center justify-center rounded-full bg-primary px-5 font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80"
        >
          Se oversikten
        </Link>
      ) : (
        <Link
          href="/"
          className="mt-2 inline-flex h-11 items-center justify-center rounded-full bg-primary px-5 font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80"
        >
          Til forsiden
        </Link>
      )}
      <button
        type="button"
        onClick={reset}
        className="text-sm font-medium text-foreground/60 underline decoration-foreground/30 underline-offset-2 transition-colors active:text-foreground/80"
      >
        Prøv å opprette på nytt
      </button>
    </main>
  );
}
