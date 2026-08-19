import type { Metadata } from "next";
import Link from "next/link";
import { ExperisLogo } from "@/components/ExperisLogo";

export const metadata: Metadata = {
  title: "Presse — eVent",
  description: "Pressemelding: eVent og Experis inngår historisk samarbeid.",
};

export default function PresseSide() {
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-5 pt-24 pb-16"
    >
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="flex items-center gap-2.5 text-primary">
          <span className="text-base font-extrabold tracking-tight">eVent</span>
          <span className="text-foreground/25" aria-hidden="true">
            |
          </span>
          <ExperisLogo className="h-5 w-auto" />
        </div>
        <p className="text-xs font-semibold tracking-wide text-foreground/40 uppercase">
          Pressemelding — 18. august 2026
        </p>
        <h1 className="text-xl font-semibold tracking-tight text-balance">
          eVent og Experis inngår historisk samarbeid om all eventplanlegging
        </h1>
      </div>

      <div className="flex flex-col gap-5 rounded-2xl bg-surface p-5 text-sm leading-relaxed text-foreground/80">
        <p>
          eVent, den nyoppstartede plattformen for digitale arrangementsinvitasjoner, kunngjør i
          dag et historisk samarbeid med Experis Bergen. Fra og med nå og ut august vil Experis
          benytte eVent til <strong>all</strong> eventplanlegging — fra sommerfester til
          minigolfkvelder.
        </p>
        <p>
          Samarbeidet regnes internt som den mest betydningsfulle avtalen i eVent sin historie,
          en historie som på tidspunktet for denne pressemeldingen strekker seg mangfoldige
          timer tilbake.
        </p>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">Hva betyr dette i praksis?</h2>
        <ul className="flex flex-col gap-3">
          <li className="rounded-2xl bg-surface p-4 text-sm text-foreground/80">
            <span className="font-medium text-foreground">Én lenke, ikke tjue regneark.</span>{" "}
            Alle arrangementer opprettes og deles gjennom eVent — ingen flere Excel-ark med
            gjestelister som lever sitt eget liv i innboksen.
          </li>
          <li className="rounded-2xl bg-surface p-4 text-sm text-foreground/80">
            <span className="font-medium text-foreground">Allergier registreres digitalt.</span>{" "}
            Gjester melder inn allergier selv, direkte i invitasjonen — ingen flere overraskelser
            på matbordet.
          </li>
          <li className="rounded-2xl bg-surface p-4 text-sm text-foreground/80">
            <span className="font-medium text-foreground">Alle svar på ett sted.</span>{" "}
            Arrangøren ser opptelling per programpost i sanntid, uten å måtte purre manuelt.
          </li>
        </ul>
      </section>

      <div className="rounded-2xl bg-primary/10 p-5">
        <p className="text-sm text-foreground/80 italic">
          «Vi har testet mange løsninger for å planlegge sosiale arrangementer opp gjennom årene.
          eVent er det første som faktisk føles laget for oss.»
        </p>
        <p className="mt-3 text-sm font-medium text-foreground/60">— eVent-teamet</p>
      </div>

      <p className="text-xs text-foreground/40">
        Om eVent: eVent er et internt verktøy bygget av og for Experis Bergen. Se{" "}
        <Link href="/om-oss" className="underline underline-offset-2">
          Om oss
        </Link>{" "}
        for mer bakgrunn.
      </p>
    </main>
  );
}
