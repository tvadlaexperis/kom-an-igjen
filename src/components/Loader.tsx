export function Loader({ label = "Laster" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center">
      <span className="sr-only">{label}…</span>
      <p aria-hidden="true" className="flex text-xl font-extrabold tracking-tight text-primary">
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
