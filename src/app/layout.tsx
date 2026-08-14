import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "eVent",
  description: "Lag og del invitasjoner til arrangementer på sekunder.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="no" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-5 focus:py-3 focus:text-primary-foreground focus:font-medium"
        >
          Hopp til innhold
        </a>
        {children}
      </body>
    </html>
  );
}
