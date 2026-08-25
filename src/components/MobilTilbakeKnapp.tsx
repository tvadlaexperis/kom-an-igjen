"use client";

import Link from "next/link";
import { IconChevronLeft } from "@/components/icons";
import { useMobilTilbake } from "@/components/MobilTilbakeContext";

export function MobilTilbakeKnapp() {
  const { href } = useMobilTilbake();
  if (!href) return null;

  return (
    <Link
      href={href}
      title="Tilbake"
      className="glass-30 inline-flex h-11 w-11 items-center justify-center rounded-full text-foreground outline-none transition-colors hover:bg-primary-hover/15 focus-visible:outline-2 focus-visible:outline-primary active:bg-primary-hover/25"
    >
      <IconChevronLeft className="h-5 w-5" />
    </Link>
  );
}
