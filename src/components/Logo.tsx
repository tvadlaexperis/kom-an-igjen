import Link from "next/link";

export function Logo() {
  return (
    <Link
      href="/"
      className="flex items-center rounded-full px-2 py-1"
      aria-label="eVent — til forsiden"
    >
      <span className="text-xl font-extrabold tracking-tight text-primary">eVent</span>
    </Link>
  );
}
