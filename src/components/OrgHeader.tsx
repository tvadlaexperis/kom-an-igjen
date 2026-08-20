import Link from "next/link";
import { IconBell, IconPlus } from "@/components/icons";

type Props = {
  orgSlug: string;
  orgNavn: string;
  antallMedlemmer: number;
  antallInnkommende: number;
};

export function OrgHeader({ orgSlug, orgNavn, antallMedlemmer, antallInnkommende }: Props) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <Link
          href={`/${orgSlug}`}
          className="rounded-md outline-none focus-visible:outline-2 focus-visible:outline-primary"
        >
          <h1 className="text-xl font-semibold tracking-tight">{orgNavn}</h1>
        </Link>
        <p className="text-sm text-foreground/60">
          {antallMedlemmer} {antallMedlemmer === 1 ? "person" : "personer"} i teamet
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Link
          href={`/${orgSlug}/forslag-oversikt`}
          aria-label={
            antallInnkommende > 0
              ? `Innkommende forslag, ${antallInnkommende} nye`
              : "Innkommende forslag"
          }
          title="Innkommende forslag"
          className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-foreground/70 outline-none transition-colors hover:bg-primary-hover/15 hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
        >
          <IconBell className="h-5 w-5" />
          {antallInnkommende > 0 && (
            <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
              {antallInnkommende}
            </span>
          )}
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
