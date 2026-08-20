import { InternalLoggInnForm } from "@/components/InternalLoggInnForm";

type Props = { searchParams: Promise<{ feil?: string }> };

export default async function InternalLoggInnSide({ searchParams }: Props) {
  const { feil } = await searchParams;

  return (
    <main
      id="main"
      className="mx-auto flex min-h-screen w-full max-w-md flex-1 flex-col justify-center gap-6 px-5 py-10"
    >
      {feil && (
        <div className="rounded-2xl bg-surface p-5 text-center">
          <h1 className="text-lg font-semibold tracking-tight">Lenken er ugyldig eller utløpt</h1>
          <p className="mt-2 text-sm text-foreground/60">Be om en ny innloggingslenke under.</p>
        </div>
      )}
      <InternalLoggInnForm />
    </main>
  );
}
