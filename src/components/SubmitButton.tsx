"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({
  children,
  pendingText = "Oppretter…",
  disabled = false,
  compact = false,
}: {
  children: React.ReactNode;
  pendingText?: string;
  disabled?: boolean;
  /** Liten h-9-variant for tette kontekster (modaler, rader) i stedet for den vanlige h-12-siden-CTA-en. */
  compact?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      aria-busy={pending}
      className={
        compact
          ? "inline-flex h-9 items-center justify-center rounded-full bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80 disabled:opacity-60"
          : "inline-flex h-12 w-full items-center justify-center rounded-full bg-primary px-6 font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80 disabled:opacity-60 sm:w-auto"
      }
    >
      {pending ? pendingText : children}
    </button>
  );
}
