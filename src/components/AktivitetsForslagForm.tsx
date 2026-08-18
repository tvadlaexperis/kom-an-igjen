"use client";

import { useState } from "react";
import { IconCheck, IconSend } from "@/components/icons";

// Kun frontend foreløpig — ingen server action/database ennå. "Send inn"
// bekrefter bare i UI-et; kobles til admin-dashbordet i en senere runde.
export function AktivitetsForslagForm() {
  const [status, setStatus] = useState<"klar" | "sendt">("klar");
  const [tekst, setTekst] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!tekst.trim()) return;
    setStatus("sendt");
  }

  if (status === "sendt") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center gap-3 rounded-2xl bg-surface p-8 text-center"
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <IconCheck className="h-6 w-6 text-primary" />
        </span>
        <p className="text-base font-medium">Takk for forslaget!</p>
        <p className="text-sm text-foreground/60">Det havner hos arrangørene.</p>
        <button
          type="button"
          onClick={() => {
            setTekst("");
            setStatus("klar");
          }}
          className="mt-2 text-sm font-medium text-primary underline underline-offset-2"
        >
          Send inn et til
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-2xl bg-surface p-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="forslag-tekst" className="text-sm font-medium text-foreground/80">
          Hva har du lyst til at vi finner på?
        </label>
        <textarea
          id="forslag-tekst"
          name="forslag"
          value={tekst}
          onChange={(e) => setTekst(e.target.value)}
          required
          rows={4}
          placeholder="F.eks. escape room, kokkekurs, minigolf …"
          className="w-full resize-none rounded-xl bg-background px-4 py-3 text-base text-foreground placeholder:text-foreground/40"
        />
      </div>

      <button
        type="submit"
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:opacity-80"
      >
        <IconSend className="h-4 w-4" />
        Send forslag
      </button>
    </form>
  );
}
