import Link from "next/link";

export function Logo() {
  return (
    <Link
      href="/"
      className="flex flex-col items-center gap-1 rounded-full px-2 py-1"
      aria-label="eVent — til forsiden"
    >
      <span className="text-lg font-semibold tracking-tight text-foreground">
        <span className="text-primary">e</span>Vent
      </span>
      <svg
        viewBox="0 0 64 14"
        className="h-2.5 w-16 text-primary"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M2 7C6 2 10 2 14 7S22 12 26 7 34 2 38 7 46 12 50 7 58 2 62 7" />
      </svg>
    </Link>
  );
}
