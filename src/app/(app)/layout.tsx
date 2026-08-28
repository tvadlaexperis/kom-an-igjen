import { Footer } from "@/components/Footer";
import { Logo } from "@/components/Logo";
import { MobilTilbakeKnapp } from "@/components/MobilTilbakeKnapp";
import { MobilTilbakeProvider } from "@/components/MobilTilbakeContext";
import { NavMenu } from "@/components/NavMenu";
import { OrgVarselBjelle } from "@/components/OrgVarselBjelle";
import { StatusBanner } from "@/components/StatusBanner";
import { SupportChat } from "@/components/SupportChat";
import { hentOrgIdFraSesjon } from "@/lib/orgSesjon";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const innloggetOrgId = await hentOrgIdFraSesjon();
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
            <NavMenu innloggetSomArrangor={innloggetOrgId !== null} glass />
          </div>
        </div>

        {/* Desktop: logo helt til venstre, varselbjelle + hamburger gruppert til høyre.
            max-w-5xl matcher innholdsbredden på app-sidene (org-oversikt, arrangørside, medlemmer,
            forslag-oversikt, opprett) slik at hamburger/logo/bjelle alignes med kortene under. */}
        <div className="mx-auto hidden w-full max-w-5xl items-center justify-between gap-4 bg-background px-4 py-2.5 md:flex">
          <Logo innloggetSomArrangor={innloggetOrgId !== null} />
          <div className="flex items-center gap-2">
            {innloggetOrgId && <OrgVarselBjelle />}
            <NavMenu innloggetSomArrangor={innloggetOrgId !== null} />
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
