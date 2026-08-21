type Props = { loggUtAction: () => Promise<void> };

export function OrgFooterLoggUt({ loggUtAction }: Props) {
  return (
    <form action={loggUtAction} className="mt-4 flex justify-center">
      <button
        type="submit"
        className="text-sm font-medium text-foreground/40 underline outline-none transition-colors hover:text-foreground/60 active:text-foreground/70 focus-visible:outline-2 focus-visible:outline-primary"
      >
        Logg ut
      </button>
    </form>
  );
}
