import { eq } from "drizzle-orm";
import { db } from "@/db";
import { personer } from "@/db/schema";
import { Footer } from "@/components/Footer";
import { Logo } from "@/components/Logo";
import { MobilTilbakeKnapp } from "@/components/MobilTilbakeKnapp";
import { MobilTilbakeProvider } from "@/components/MobilTilbakeContext";
import { NavMenu } from "@/components/NavMenu";
import { OrgProfilAvatar } from "@/components/OrgProfilAvatar";
import { OrgVarselBjelle } from "@/components/OrgVarselBjelle";
import { StatusBanner } from "@/components/StatusBanner";
import { SupportChat } from "@/components/SupportChat";
import { hentOrgIdFraSesjon, hentOrgPersonFraSesjon } from "@/lib/orgSesjon";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [innloggetOrgId, orgPerson] = await Promise.all([hentOrgIdFraSesjon(), hentOrgPersonFraSesjon()]);
  // Kun en navngitt økt (personId) har et navn å vise initialer for — en
  // passord-økt gir ingen orgPerson, se OrgProfilAvatar.tsx.
  const personNavn = orgPerson
    ? ((await db.select({ navn: personer.navn }).from(personer).where(eq(personer.id, orgPerson.personId)).limit(1))[0]
        ?.navn ?? null)
    : null;
  return (
    <MobilTilbakeProvider>
      <header className="print:hidden sticky top-0 z-40">
        {/* Mobil: tilbakeknapp venstre (kun på under-sider, tom på rot-sider — grid
            garanterer sentrert logo uansett), bjelle + prikker-meny gruppert høyre,
            samme rekkefølge som desktop-blokken under. glass-header (grå/--background-
            basert, IKKE glass-30/--surface) sitter på selve raden slik at headeren leser
            som appens grå bakgrunn med glass, ikke en hvit plate oppå den ("egentlig er
            det jeg ber om å fjerne hvitfarge på header", bruker 2026-08-25) — de hvite
            glass-30-knappene inni (tilbake, bjelle, meny) gir selve glass-kontrasten. */}
        <div className="glass-header mx-auto grid w-full max-w-md grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 pb-2.5 pt-[calc(env(safe-area-inset-top)+0.625rem)] md:hidden">
          <div className="flex items-center justify-start">
            <MobilTilbakeKnapp />
          </div>
          <Logo innloggetSomArrangor={innloggetOrgId !== null} />
          <div className="flex items-center justify-end gap-1">
            {innloggetOrgId && <OrgVarselBjelle glass />}
            {personNavn && <OrgProfilAvatar navn={personNavn} glass />}
            <NavMenu innloggetSomArrangor={innloggetOrgId !== null} glass />
          </div>
        </div>

        {/* Desktop: bg-primary på en full-bredde ytre rad (samme mønster som StatusBanner
            under — ingen max-w på selve fargeflaten) slik at fargen går helt til kanten på
            brede skjermer, ikke bare innenfor den sentrerte max-w-5xl-kolonnen. Logo/bjelle/
            hamburger holdes på nøyaktig samme posisjon som før via den indre mx-auto max-w-5xl-
            raden. invers kun her (desktop) — mobil beholder det grå glass-headeret uendret,
            jf. brukerønske 2026-08-28 om å ikke røre mobil. */}
        <div className="hidden bg-primary md:block">
          <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-2.5">
            <Logo innloggetSomArrangor={innloggetOrgId !== null} invers />
            <div className="flex items-center gap-2">
              {innloggetOrgId && <OrgVarselBjelle invers />}
              {personNavn && <OrgProfilAvatar navn={personNavn} invers />}
              <NavMenu innloggetSomArrangor={innloggetOrgId !== null} invers />
            </div>
          </div>
        </div>
        <StatusBanner />
      </header>
      {children}
      <Footer />
      {innloggetOrgId && <SupportChat />}
    </MobilTilbakeProvider>
  );
}
