import Link from "next/link";
import { STANDARD_ORG_SLUG } from "@/lib/orgKonstant";

export function Logo({
  innloggetSomArrangor = false,
  invers = false,
}: {
  innloggetSomArrangor?: boolean;
  invers?: boolean;
}) {
  const href = innloggetSomArrangor ? `/${STANDARD_ORG_SLUG}` : "/";
  return (
    <Link
      href={href}
      className="flex items-center rounded-full px-2 py-1"
      aria-label={innloggetSomArrangor ? "Kom´an — til mine arrangementer" : "Kom´an — til forsiden"}
    >
      <span
        className={`font-wordmark inline-flex items-baseline text-xl font-bold tracking-tight ${invers ? "text-primary-foreground" : "text-primary"}`}
      >
        Kom
        <span
          aria-hidden="true"
          className={`mx-[0.05em] inline-block h-[0.4em] w-[0.12em] translate-x-[0.11em] translate-y-[-0.44em] rotate-45 rounded-full ${invers ? "bg-primary-foreground" : "bg-primary"}`}
        />
        an
      </span>
    </Link>
  );
}
