"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function ArrangorFaneNav({ kortkode }: { kortkode: string }) {
  const pathname = usePathname();
  const faner = [
    { href: `/a/${kortkode}/forhandsvisning`, label: "Forhåndsvisning" },
    { href: `/a/${kortkode}`, label: "Administrer" },
    { href: `/a/${kortkode}/rediger`, label: "Rediger" },
  ];

  return (
    <nav aria-label="Arrangørside-faner" className="flex gap-1.5">
      {faner.map((fane) => {
        const aktiv = pathname === fane.href;
        return (
          <Link
            key={fane.href}
            href={fane.href}
            aria-current={aktiv ? "page" : undefined}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
              aktiv
                ? "bg-primary text-primary-foreground"
                : "bg-surface text-foreground/70 hover:text-foreground"
            }`}
          >
            {fane.label}
          </Link>
        );
      })}
    </nav>
  );
}
