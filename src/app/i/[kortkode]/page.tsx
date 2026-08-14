import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { arrangementer, delarrangementer } from "@/db/schema";

const datoFormat = new Intl.DateTimeFormat("nb-NO", {
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

type Props = { params: Promise<{ kortkode: string }>; searchParams: Promise<{ ny?: string }> };

async function hentArrangement(kortkode: string) {
  try {
    const rader = await db
      .select()
      .from(arrangementer)
      .where(eq(arrangementer.kortkode, kortkode))
      .limit(1);
    return rader[0] ?? null;
  } catch (err) {
    console.error("hentArrangement failed", err);
    return undefined;
  }
}

export default async function InvitasjonPage({ params, searchParams }: Props) {
  const { kortkode } = await params;
  const { ny } = await searchParams;
  const arrangement = await hentArrangement(kortkode);

  if (arrangement === undefined) {
    return (
      <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="text-xl font-semibold">Noe gikk galt</h1>
        <p className="text-sm text-foreground/60">
          Klarte ikke å hente arrangementet akkurat nå. Prøv å laste siden på nytt om litt.
        </p>
      </main>
    );
  }

  if (!arrangement) notFound();

  const deler = await db
    .select()
    .from(delarrangementer)
    .where(eq(delarrangementer.arrangementId, arrangement.id));

  return (
    <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 py-10">
      {ny === "1" && (
        <p className="rounded-xl bg-primary/10 px-4 py-3 text-sm font-medium text-primary" role="status">
          Arrangementet er opprettet! Lenken under er klar til å deles.
        </p>
      )}

      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{arrangement.tittel}</h1>
        <p className="text-sm text-foreground/60">{datoFormat.format(arrangement.tidspunkt)}</p>
        <p className="text-sm text-foreground/60">{arrangement.stedNavn}</p>
      </header>

      {deler.length > 0 && (
        <section aria-labelledby="deler-heading" className="rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-border">
          <h2 id="deler-heading" className="text-base font-semibold">
            Delarrangementer
          </h2>
          <ul className="mt-3 flex flex-col gap-3">
            {deler.map((del) => (
              <li key={del.id} className="rounded-xl border border-border p-3">
                <p className="font-medium">{del.navn}</p>
                <p className="text-sm text-foreground/60">{datoFormat.format(del.tidspunkt)}</p>
                {del.tilbyrMiddag && <p className="text-sm text-foreground/60">Middag tilbys</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-sm text-foreground/50">
        Spørreskjemaet for påmelding kommer her — RSVP-flyten er neste steg.
      </p>
    </main>
  );
}
