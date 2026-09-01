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
      <p
        aria-hidden="true"
        className={`font-wordmark flex items-baseline ${STORRELSER[storrelse]} font-bold tracking-tight text-primary`}
      >
        Kom
        <span className="mx-[0.05em] inline-block  translate-y-[-0.50em]">
          <span className="loader-spinn block h-[0.4em] w-[0.12em] rounded-full bg-primary" />
        </span>
        an
      </p>
    </div>
  );
}
