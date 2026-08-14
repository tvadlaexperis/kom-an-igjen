import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { NavMenu } from "@/components/NavMenu";
import { Providers } from "@/components/Providers";
import { ThemeToggle } from "@/components/ThemeToggle";
import "./globals.css";

export const metadata: Metadata = {
  title: "eVent",
  description: "Lag og del invitasjoner til arrangementer på sekunder.",
};

const TEMA_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("event-theme");if(t==="lys")document.documentElement.setAttribute("data-theme","light");else if(t==="mork")document.documentElement.setAttribute("data-theme","dark");}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="no" className="h-full antialiased">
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
          <div className="fixed top-4 left-4 z-40">
            <NavMenu />
          </div>
          <div className="fixed top-3 left-1/2 z-30 -translate-x-1/2">
            <Logo />
          </div>
          <div className="fixed top-4 right-4 z-40">
            <ThemeToggle />
          </div>
          {children}
        </Providers>
      </body>
    </html>
  );
}
