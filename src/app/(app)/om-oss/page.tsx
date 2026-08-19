import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Om oss — eVent",
  description: "Historien om eVent, fra null kunder til én kunde.",
};

export default function OmOssSide() {
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-24 pb-16"
    >
      <header className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">Om oss</h1>
        <p className="text-sm text-foreground/60">Fra ingenting til noe, på rekordtid.</p>
      </header>

      <div className="flex flex-col gap-5 rounded-2xl bg-surface p-5 text-sm leading-relaxed text-foreground/80">
        <p>
          Det startet i det små. I går. Ingen kunder, ingen brukere, ingen inbound-leads — bare en
          idé, en tom database, og en editor som var åpen litt lenger enn planlagt.
        </p>
        <p>
          I dag har vi <strong className="text-foreground">én kunde.</strong> Én. Og likevel
          omtaler vi det internt som en periode med enorm vekst — teknisk sett en økning på
          uendelig prosent, siden vi gikk fra null til én på under ett døgn. Ingen andre selskaper
          i bransjen kan vise til den samme veksttakten. Vi har sjekket.
        </p>
        <p>
          Entusiasmen på kontoret er, med respekt å melde, enorm. Vi har allerede begynt å
          diskutere hvordan vi skal håndtere kunde nummer to, og har lagt en foreløpig plan for
          hvordan vi unngår at suksessen stiger oss til hodet.
        </p>
        <p>
          eVent er bygget av og for Experis Bergen — et internt verktøy for å planlegge og dele
          invitasjoner til bedriftsarrangementer, uten regneark, uten tapte tråder i e-postkjeden,
          og uten at noen glemmer å spørre om allergier før det er for sent.
        </p>
      </div>

      <div className="rounded-2xl bg-primary/10 p-5">
        <p className="text-sm text-foreground/80">
          Vi gleder oss til å se hvor dette går. Sannsynligvis til neste skalldyrsfest.
        </p>
      </div>
    </main>
  );
}
