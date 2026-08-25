"use client";

import { useTransition } from "react";
import { avvisPerson } from "@/app/(app)/a/[kortkode]/actions";

export function AvvisGjestKnapp({
  kortkode,
  personId,
  navn,
}: {
  kortkode: string;
  personId: string;
  navn: string;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      onClick={() => {
        if (!window.confirm(`Avvise ${navn}? Dette kan ikke angres.`)) return;
        startTransition(() => avvisPerson(kortkode, personId));
      }}
      disabled={isPending}
      aria-label={`Forkast ${navn}`}
      title={`Forkast ${navn}`}
      className="glass-30 flex-1 rounded-full bg-red-500/10 px-4 py-2 text-sm font-medium text-red-600 outline-none transition-colors hover:bg-red-500/20 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 dark:text-red-400"
    >
      Forkast
    </button>
  );
}
