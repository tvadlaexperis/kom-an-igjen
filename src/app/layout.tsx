import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Logo } from "@/components/Logo";
import { NavMenu } from "@/components/NavMenu";
import { Providers } from "@/components/Providers";
import { SettingsModal } from "@/components/SettingsModal";
import { STANDARD_ORG_SLUG } from "@/lib/orgKonstant";
import "./globals.css";

export const metadata: Metadata = {
  title: "eVent",
  description: "Lag og del invitasjoner til arrangementer på sekunder.",
};

const TEMA_INIT_SCRIPT = `(function(){try{
var t=localStorage.getItem("event-theme");
if(t==="lys")document.documentElement.setAttribute("data-theme","light");
else if(t==="mork")document.documentElement.setAttribute("data-theme","dark");
var f=localStorage.getItem("event-primary-color");
if(f){
var n=parseInt(f.replace("#",""),16),r=(n>>16)&255,g=(n>>8)&255,b=n&255;
var lin=[r,g,b].map(function(v){var c=v/255;return c<=0.03928?c/12.92:Math.pow((c+0.055)/1.055,2.4);});
var lum=0.2126*lin[0]+0.7152*lin[1]+0.0722*lin[2];
document.documentElement.style.setProperty("--primary",f);
document.documentElement.style.setProperty("--primary-foreground",lum>0.4?"#1d1d1f":"#ffffff");
}
}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="no" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEMA_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-5 focus:py-3 focus:text-primary-foreground focus:font-medium"
        >
          Hopp til innhold
        </a>
        <Providers>
          <header className="print:hidden fixed inset-x-0 top-0 z-40 bg-background">
            {/* Mobil: hamburger venstre, logo sentrert (grid garanterer sentrering uansett sidebredde) */}
            <div className="mx-auto grid w-full max-w-md grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-2.5 md:hidden">
              <NavMenu />
              <Logo />
              <div className="flex justify-end">
                <SettingsModal />
              </div>
            </div>

            {/* Desktop: logo helt til venstre, hurtiglenker + innstillinger + hamburger gruppert til høyre */}
            <div className="mx-auto hidden w-full max-w-2xl items-center justify-between gap-4 px-4 py-2.5 md:flex">
              <Logo />
              <div className="flex items-center gap-2">
                <nav aria-label="Snarveier" className="flex items-center gap-5">
                  <Link
                    href={`/${STANDARD_ORG_SLUG}`}
                    className="rounded-md text-sm font-medium whitespace-nowrap text-foreground/70 outline-none transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    Dashbord
                  </Link>
                  <Link
                    href={`/${STANDARD_ORG_SLUG}/opprett`}
                    className="rounded-md text-sm font-medium whitespace-nowrap text-foreground/70 outline-none transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    Opprett arrangement
                  </Link>
                </nav>
                <SettingsModal />
                <NavMenu />
              </div>
            </div>
          </header>
          {children}
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
