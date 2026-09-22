"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { sendSupportChatMelding, type ChatMelding } from "@/components/supportChatActions";
import { HoverLabel } from "@/components/HoverLabel";
import { IconChat, IconClose, IconSend } from "@/components/icons";
import { Loader } from "@/components/Loader";

const BOT_NAVN = "Konrad";
const HILSEN = `Hei, jeg heter ${BOT_NAVN}. Jeg er her hvis du trenger hjelp til Kom´an.`;

export function SupportChat({ personToken }: { personToken?: string }) {
  const [aapen, setAapen] = useState(false);
  const [meldinger, setMeldinger] = useState<(ChatMelding & { feil?: boolean })[]>([]);
  const [tekst, setTekst] = useState("");
  const [isPending, startTransition] = useTransition();
  const bunnRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aapen) return;
    bunnRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [aapen, meldinger, isPending]);

  function sendMelding() {
    const innhold = tekst.trim();
    if (!innhold || isPending) return;

    const nyMelding: ChatMelding = { rolle: "bruker", innhold };
    const historikk = [...meldinger, nyMelding];
    setMeldinger(historikk);
    setTekst("");

    startTransition(async () => {
      const resultat = await sendSupportChatMelding(historikk, personToken);
      setMeldinger((forrige) => [
        ...forrige,
        { rolle: "assistent", innhold: resultat.reply, feil: resultat.error },
      ]);
    });
  }

  return (
    <div className="fixed bottom-5 right-5 z-40 print:hidden">
      {aapen && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label={`${BOT_NAVN} — support-assistent`}
          className="mb-3 flex h-[28rem] w-[min(90vw,22rem)] flex-col rounded-2xl border border-border bg-surface p-4"
        >
          <h2 className="text-sm font-semibold">{BOT_NAVN}</h2>

          <div
            aria-live="polite"
            className="tynn-scroll mt-3 flex flex-1 flex-col gap-3 overflow-y-auto"
          >
            <div className="max-w-[85%] rounded-2xl bg-background px-4 py-2.5 text-sm text-foreground/80">
              {HILSEN}
            </div>

            {meldinger.map((m, i) => (
              <div
                key={i}
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                  m.rolle === "bruker"
                    ? "self-end bg-primary text-primary-foreground"
                    : m.feil
                      ? "bg-primary/10 text-primary"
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

          <div className="mt-3 flex items-center gap-2">
            <label htmlFor="support-chat-input" className="sr-only">
              Skriv en melding til {BOT_NAVN}
            </label>
            <input
              id="support-chat-input"
              type="text"
              value={tekst}
              onChange={(e) => setTekst(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  sendMelding();
                }
              }}
              placeholder="Skriv en melding …"
              className="w-full rounded-xl bg-background px-4 py-3 text-base text-foreground placeholder:text-foreground/40"
            />
            <HoverLabel tekst="Send melding">
              <button
                type="button"
                onClick={sendMelding}
                disabled={isPending || !tekst.trim()}
                aria-label="Send melding"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80 disabled:opacity-60"
              >
                <IconSend className="h-5 w-5" />
              </button>
            </HoverLabel>
          </div>
        </div>
      )}

      <HoverLabel tekst={aapen ? "Lukk chat" : `Snakk med ${BOT_NAVN}`} className="ml-auto inline-flex" align="end">
        <button
          type="button"
          onClick={() => setAapen((v) => !v)}
          aria-label={aapen ? `Lukk ${BOT_NAVN}` : `Åpne ${BOT_NAVN}, support-assistent`}
          aria-pressed={aapen}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80"
        >
          {aapen ? <IconClose className="h-6 w-6" /> : <IconChat className="h-6 w-6" />}
        </button>
      </HoverLabel>
    </div>
  );
}
