import { Footer } from "@/components/Footer";
import { Logo } from "@/components/Logo";
import { NavMenu } from "@/components/NavMenu";
import { OrgVarselBjelle } from "@/components/OrgVarselBjelle";
import { StatusBanner } from "@/components/StatusBanner";
import { SupportChat } from "@/components/SupportChat";
import { hentOrgIdFraSesjon } from "@/lib/orgSesjon";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const innloggetOrgId = await hentOrgIdFraSesjon();
  return (
    <>
      <header className="print:hidden sticky top-0 z-40 bg-background">
        {/* Mobil: hamburger venstre, logo sentrert (grid garanterer sentrering uansett sidebredde) */}
        <div className="mx-auto grid w-full max-w-md grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-2.5 md:hidden">
          <NavMenu innloggetSomArrangor={innloggetOrgId !== null} />
          <Logo innloggetSomArrangor={innloggetOrgId !== null} />
          <div className="flex items-center justify-end gap-1">
            <OrgVarselBjelle />
          </div>
        </div>

        {/* Desktop: logo helt til venstre, varselbjelle + hamburger gruppert til høyre.
            max-w-6xl er bevisst bredere enn innholdet under (max-w-4xl på org-admin-sidene) — gir
            headeren mer luft/pust i stedet for å være låst til nøyaktig samme bredde som innholdet. */}
        <div className="mx-auto hidden w-full max-w-6xl items-center justify-between gap-4 px-4 py-2.5 md:flex">
          <Logo innloggetSomArrangor={innloggetOrgId !== null} />
          <div className="flex items-center gap-2">
            <OrgVarselBjelle />
            <NavMenu innloggetSomArrangor={innloggetOrgId !== null} />
          </div>
        </div>
        <StatusBanner />
      </header>
      {children}
      <Footer />
      {innloggetOrgId && <SupportChat />}
    </>
  );
}
