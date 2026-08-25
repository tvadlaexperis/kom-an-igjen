"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  sendChatMelding,
  type ChatMelding,
  type UtkastData,
} from "@/app/(app)/[orgSlug]/opprett/chatActions";
import { IconSend } from "@/components/icons";
import { Loader } from "@/components/Loader";

const BOT_NAVN = "Evy";
const GREETING = `Hei, jeg heter ${BOT_NAVN}. Fortell meg om arrangementet, så fyller jeg inn skjemaet for deg.`;

export function EventChat({
  organisasjonId,
  orgSlug,
  onUtkast,
  seedTekst,
}: {
  organisasjonId: string;
  orgSlug: string;
  onUtkast: (utkast: UtkastData) => void;
  seedTekst?: string;
}) {
  const [meldinger, setMeldinger] = useState<(ChatMelding & { feil?: boolean })[]>([]);
  const [tekst, setTekst] = useState("");
  const [isPending, startTransition] = useTransition();
  const bunnRef = useRef<HTMLDivElement>(null);
  const harSendtSeed = useRef(false);

  useEffect(() => {
    bunnRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [meldinger, isPending]);

  function sendMelding(innholdOverride?: string) {
    const innhold = (innholdOverride ?? tekst).trim();
    if (!innhold || isPending) return;

    const nyMelding: ChatMelding = { rolle: "bruker", innhold };
    const historikk = [...meldinger, nyMelding];
    setMeldinger(historikk);
    setTekst("");

    startTransition(async () => {
      const resultat = await sendChatMelding(organisasjonId, orgSlug, historikk);
      setMeldinger((forrige) => [
        ...forrige,
        { rolle: "assistent", innhold: resultat.reply, feil: resultat.error },
      ]);
      if (resultat.utkast) onUtkast(resultat.utkast);
    });
  }

  useEffect(() => {
    if (!seedTekst || harSendtSeed.current) return;
    harSendtSeed.current = true;
    sendMelding(`Lag et forslag til arrangement basert på dette: "${seedTekst}"`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedTekst]);

  return (
    <div className="rounded-2xl bg-surface p-5">
      <h2 className="text-base font-semibold">Lag arrangement med assistenten {BOT_NAVN}</h2>

      <div
        aria-live="polite"
        className="tynn-scroll mt-4 flex max-h-80 flex-col gap-3 overflow-y-auto"
      >
        <div className="max-w-[85%] rounded-2xl bg-background px-4 py-2.5 text-sm text-foreground/80">
          {GREETING}
        </div>

        {meldinger.map((m, i) => (
          <div
            key={i}
            className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
              m.rolle === "bruker"
                ? "self-end bg-primary text-primary-foreground"
                : m.feil
                  ? "bg-[#6b0000]/10 text-primary dark:bg-[#6b0000]/20"
                  : "bg-background text-foreground/80"
            }`}
          >
            {m.innhold}
          </div>
        ))}

        {isPending && (
          <div className="max-w-[85%] rounded-2xl bg-background px-4 py-2.5">
            <Loader label="Tenker" storrelse="sm" />
          </div>
        )}

        <div ref={bunnRef} />
      </div>

      <div className="mt-4 flex items-center gap-2">
        <label htmlFor="chat-input" className="sr-only">
          Skriv en melding til {BOT_NAVN}
        </label>
        <input
          id="chat-input"
          type="text"
          value={tekst}
          onChange={(e) => setTekst(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              sendMelding();
            }
          }}
          placeholder={`Skriv til ${BOT_NAVN} …`}
          className="w-full rounded-xl bg-background px-4 py-3 text-base text-foreground placeholder:text-foreground/40"
        />
        <button
          type="button"
          onClick={() => sendMelding()}
          disabled={isPending || !tekst.trim()}
          aria-label="Send melding"
          className="glass-primary flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80 disabled:opacity-60"
        >
          <IconSend className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
