import { desc } from "drizzle-orm";
import { db } from "@/db";
import { anmeldelser } from "@/db/schema";
import { AnmeldelserModal } from "@/components/AnmeldelserModal";
import { IconStar } from "@/components/icons";

type Anmeldelse = {
  sitat: string;
  navn: string;
  stjerner: number;
};

function AnmeldelseKort({
  anmeldelse,
  skjultForSkjermleser,
}: {
  anmeldelse: Anmeldelse;
  skjultForSkjermleser?: boolean;
}) {
  return (
    <figure
      aria-hidden={skjultForSkjermleser}
      className="flex w-36 shrink-0 flex-col gap-1.5 rounded-2xl bg-surface p-3 text-left"
    >
      <div className="flex gap-0.5" aria-hidden="true">
        {Array.from({ length: 5 }).map((_, i) => (
          <IconStar
            key={i}
            className={`h-2 w-2 ${i < anmeldelse.stjerner ? "text-[#FFCC00]" : "text-foreground/15"}`}
          />
        ))}
      </div>
      <blockquote className="line-clamp-3 text-[11px] leading-snug text-foreground/80">
        &ldquo;{anmeldelse.sitat}&rdquo;
      </blockquote>
      <figcaption className="text-[10px] font-medium text-foreground/50">
        {anmeldelse.navn}
      </figcaption>
    </figure>
  );
}

export async function AnmeldelserBanner() {
  const rader = await db.select().from(anmeldelser).orderBy(desc(anmeldelser.opprettet)).limit(50);
  if (rader.length === 0) return null;

  const liste: Anmeldelse[] = rader.map((r) => ({
    sitat: r.tekst,
    navn: r.avsender ?? "Anonym",
    stjerner: r.stjerner,
  }));

  return (
    <section aria-label="Anmeldelser" className="mt-4 w-full py-2 md:mt-8">
      <h2 className="sr-only">Hva teamet sier om Kom&acute;an</h2>
      <div className="w-full overflow-hidden">
        <div className="animate-marquee flex w-max gap-3">
          {liste.map((a, i) => (
            <AnmeldelseKort key={i} anmeldelse={a} />
          ))}
          {liste.map((a, i) => (
            <AnmeldelseKort key={`duplikat-1-${i}`} anmeldelse={a} skjultForSkjermleser />
          ))}
          {liste.map((a, i) => (
            <AnmeldelseKort key={`duplikat-2-${i}`} anmeldelse={a} skjultForSkjermleser />
          ))}
        </div>
      </div>
      <div className="mx-auto mt-3 flex w-full max-w-5xl justify-end px-4">
        <AnmeldelserModal anmeldelser={liste} />
      </div>
    </section>
  );
}
