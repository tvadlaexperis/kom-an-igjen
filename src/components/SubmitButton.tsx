"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="inline-flex h-12 w-full items-center justify-center rounded-full bg-primary px-6 font-medium text-primary-foreground shadow-sm transition-opacity active:opacity-80 disabled:opacity-60 sm:w-auto"
    >
      {pending ? "Oppretter…" : children}
    </button>
  );
}
