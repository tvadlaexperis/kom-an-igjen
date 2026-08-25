"use client";

import { useTransition } from "react";
import { slettAktivitetsforslag } from "@/app/(app)/[orgSlug]/forslag-oversikt/actions";
import { IconTrash } from "@/components/icons";

export function SlettForslagKnapp({ orgSlug, forslagId }: { orgSlug: string; forslagId: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      onClick={() => {
        if (!window.confirm("Slette dette forslaget? Dette kan ikke angres.")) return;
        startTransition(() => slettAktivitetsforslag(orgSlug, forslagId));
      }}
      disabled={isPending}
      aria-label="Slett forslag"
      title="Slett forslag"
      className="glass-30 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-foreground/40 outline-none transition-colors hover:bg-red-500/10 hover:text-red-600 active:bg-red-500/20 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 dark:hover:text-red-400"
    >
      <IconTrash className="h-4 w-4" />
    </button>
  );
}
