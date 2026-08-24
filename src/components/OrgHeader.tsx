import Link from "next/link";
import { IconPlus, IconUsers } from "@/components/icons";

type Props = {
  orgSlug: string;
  orgNavn: string;
  antallMedlemmer: number;
};

export function OrgHeader({ orgSlug, orgNavn, antallMedlemmer }: Props) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <Link
          href={`/${orgSlug}`}
          className="rounded-md outline-none focus-visible:outline-2 focus-visible:outline-primary"
        >
          <h1 className="text-xl font-semibold tracking-tight">Mine arrangementer</h1>
        </Link>
        <p className="text-sm text-foreground/60">
          {orgNavn} · {antallMedlemmer} {antallMedlemmer === 1 ? "person" : "personer"} i teamet
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Link
          href={`/${orgSlug}/medlemmer`}
          className="inline-flex h-11 items-center gap-1.5 rounded-full bg-primary/10 px-4 text-sm font-medium text-primary outline-none transition-colors hover:bg-primary-hover/15 focus-visible:outline-2 focus-visible:outline-primary active:bg-primary-hover/25"
        >
          <IconUsers className="h-4 w-4" />
          Administrer medlemmer
        </Link>
        <Link
          href={`/${orgSlug}/opprett`}
          className="inline-flex h-11 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground outline-none transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-primary active:opacity-80"
        >
          <IconPlus className="h-4 w-4" />
          Opprett arrangement
        </Link>
      </div>
    </div>
  );
}
