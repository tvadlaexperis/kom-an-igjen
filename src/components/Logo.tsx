import Link from "next/link";
import { STANDARD_ORG_SLUG } from "@/lib/orgKonstant";

export function Logo({ innloggetSomArrangor = false }: { innloggetSomArrangor?: boolean }) {
  const href = innloggetSomArrangor ? `/${STANDARD_ORG_SLUG}` : "/";
  return (
    <Link
      href={href}
      className="flex items-center rounded-full px-2 py-1"
      aria-label={innloggetSomArrangor ? "eVent — til mine arrangementer" : "eVent — til forsiden"}
    >
      <span className="text-xl font-extrabold tracking-tight text-primary">eVent</span>
    </Link>
  );
}
