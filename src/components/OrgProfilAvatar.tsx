import Link from "next/link";
import { initialerFraNavn } from "@/lib/navnInitialer";
import { STANDARD_ORG_SLUG } from "@/lib/orgKonstant";

// Vises kun for en navngitt økt (personId i org_sesjon) — en passord-økt har
// ikke noe navn å utlede initialer fra, se validated-roaming-falcon.md Del 1.
// Speiler InternalHeader.tsx sin lokale ProfilAvatar 1:1 (samme størrelse/farger),
// men eksportert som egen komponent siden regular Koman-headeren allerede er delt
// på flere filer (NavMenu, OrgVarselBjelle) i stedet for én InternalHeader.tsx.
export function OrgProfilAvatar({
  navn,
  glass = false,
  invers = false,
}: {
  navn: string;
  glass?: boolean;
  invers?: boolean;
}) {
  return (
    <Link
      href={`/${STANDARD_ORG_SLUG}/profil`}
      aria-label="Min profil"
      title={navn}
      className={`flex shrink-0 items-center justify-center rounded-full text-sm font-semibold outline-none transition-colors focus-visible:outline-2 ${
        invers
          ? "text-primary-foreground hover:bg-primary-foreground/15 active:bg-primary-foreground/25 focus-visible:outline-primary-foreground"
          : "text-foreground hover:bg-primary-hover/15 active:bg-primary-hover/25 focus-visible:outline-primary"
      } ${glass ? "glass-30 h-12 w-12" : "h-11 w-11"}`}
    >
      {initialerFraNavn(navn)}
    </Link>
  );
}
