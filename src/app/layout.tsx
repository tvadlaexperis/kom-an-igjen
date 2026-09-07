import type { Metadata, Viewport } from "next";
import { Providers } from "@/components/Providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kom´an",
  description: "Lag og del invitasjoner på under to minutter.",
  appleWebApp: {
    title: "Kom´an",
    statusBarStyle: "black-translucent",
    startupImage: "/apple-splash",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1b2a5e" },
    { media: "(prefers-color-scheme: dark)", color: "#6fa3c9" },
  ],
  viewportFit: "cover",
};

// Speiler de statiske media-query-taggene over for eksplisitt tema-valg (TemaVelger),
// som skal overstyre OS-innstillingen — matcher ikke prefers-color-scheme alene.
const TEMA_INIT_SCRIPT = `(function(){try{
var t=localStorage.getItem("event-theme");
var c=null;
if(t==="lys"){document.documentElement.setAttribute("data-theme","light");c="#1b2a5e";}
else if(t==="mork"){document.documentElement.setAttribute("data-theme","dark");c="#6fa3c9";}
if(c){
var m=document.head.querySelector('meta[name="theme-color"][data-dynamic]');
if(!m){m=document.createElement("meta");m.setAttribute("name","theme-color");m.setAttribute("data-dynamic","");document.head.appendChild(m);}
m.setAttribute("content",c);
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
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
