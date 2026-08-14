import Link from "next/link";

export function Logo() {
  return (
    <Link
      href="/"
      className="flex items-center gap-2 rounded-full px-2 py-1"
      aria-label="eVent — til forsiden"
    >
      <svg viewBox="0 0 32 32" className="h-7 w-7 shrink-0" aria-hidden="true">
        <rect width="32" height="32" rx="10" className="fill-primary" />
        <circle cx="10" cy="22" r="9" className="fill-background" />
      </svg>
      <span className="text-lg font-semibold tracking-tight text-foreground">eVent</span>
    </Link>
  );
}
