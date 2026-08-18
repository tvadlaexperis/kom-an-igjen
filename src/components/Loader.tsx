const STORRELSER = {
  md: "text-xl",
  sm: "text-base",
} as const;

export function Loader({
  label = "Laster",
  storrelse = "md",
}: {
  label?: string;
  storrelse?: keyof typeof STORRELSER;
}) {
  return (
    <div role="status" className="flex items-center justify-center">
      <span className="sr-only">{label}…</span>
      <p aria-hidden="true" className={`flex ${STORRELSER[storrelse]} font-extrabold tracking-tight text-primary`}>
        <span className="loader-e" style={{ animationDelay: "0ms" }}>
          e
        </span>
        <span className="loader-e" style={{ animationDelay: "150ms" }}>
          e
        </span>
        <span className="loader-e" style={{ animationDelay: "300ms" }}>
          e
        </span>
        <span className="loader-e" style={{ animationDelay: "450ms" }}>
          e
        </span>
        <span>Vent</span>
      </p>
    </div>
  );
}
