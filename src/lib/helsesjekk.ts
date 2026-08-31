import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { hendelseslogg, tjenestestatus } from "@/db/schema";
import { nyId } from "@/lib/id";

export type TjenesteStatus = { oppe: boolean; ukjent?: boolean; detaljer?: string; sjekketTid: Date };

const CHATBOT_CACHE_LEVETID_MS = 5 * 60 * 1000;
const CF_MODEL = process.env.CF_MODEL || "@cf/meta/llama-3.1-8b-instruct";

function medTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error("Tidsavbrudd")), ms)),
  ]);
}

// Feil logges kun for eksterne tjenester (chatbot, geokoding, værmelding) — databasefeil kan
// ikke skrives TIL databasen når databasen selv er nede, så det dekkes ikke her.
export async function loggHendelse(
  tjeneste: "chatbot" | "geokoding" | "epost" | "vaermelding",
  melding: string,
  detaljer?: Record<string, unknown>,
): Promise<void> {
  try {
    await db.insert(hendelseslogg).values({ id: nyId(), tjeneste, melding, detaljer: detaljer ?? null });
  } catch (err) {
    console.error("loggHendelse feilet", err);
  }
}

export async function sjekkDatabaseLive(): Promise<TjenesteStatus> {
  try {
    await medTimeout(db.run(sql`select 1`), 2000);
    return { oppe: true, sjekketTid: new Date() };
  } catch (err) {
    return { oppe: false, detaljer: err instanceof Error ? err.message : "Ukjent feil", sjekketTid: new Date() };
  }
}

type LiveSjekk = { oppe: boolean; detaljer?: string };

async function sjekkChatbotLive(): Promise<LiveSjekk> {
  const accountId = process.env.CF_ACCOUNT_ID;
  const apiToken = process.env.CF_API_TOKEN;
  if (!accountId || !apiToken) {
    return { oppe: false, detaljer: "CF_ACCOUNT_ID/CF_API_TOKEN mangler" };
  }

  try {
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${CF_MODEL}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ messages: [{ role: "user", content: "ping" }], max_tokens: 5 }),
        signal: AbortSignal.timeout(8000),
      },
    );
    const data = await res.json();
    if (!res.ok || !data.success) {
      return { oppe: false, detaljer: JSON.stringify(data.errors ?? res.statusText) };
    }
    return { oppe: true };
  } catch (err) {
    return { oppe: false, detaljer: err instanceof Error ? err.message : "Ukjent feil" };
  }
}

// Leser cachet chatbot-status; forfrisker (lazy) hvis eldre enn 5 min eller mangler.
// Caching holder kostnad/frekvens nede uten å trenge en egen cron-jobb.
export async function hentChatbotStatus(): Promise<TjenesteStatus> {
  try {
    const rader = await db
      .select()
      .from(tjenestestatus)
      .where(sql`${tjenestestatus.tjeneste} = 'chatbot'`)
      .limit(1);
    const cachet = rader[0];
    const erFersk = cachet && Date.now() - cachet.sjekketTid.getTime() < CHATBOT_CACHE_LEVETID_MS;

    if (cachet && erFersk) {
      return { oppe: cachet.oppe, detaljer: cachet.detaljer ?? undefined, sjekketTid: cachet.sjekketTid };
    }

    const resultat = await sjekkChatbotLive();
    const sjekketTid = new Date();
    await db
      .insert(tjenestestatus)
      .values({ tjeneste: "chatbot", oppe: resultat.oppe, sjekketTid, detaljer: resultat.detaljer ?? null })
      .onConflictDoUpdate({
        target: tjenestestatus.tjeneste,
        set: { oppe: resultat.oppe, sjekketTid, detaljer: resultat.detaljer ?? null },
      });
    if (!resultat.oppe) {
      await loggHendelse("chatbot", resultat.detaljer ?? "Chatbot svarte ikke", {
        modell: CF_MODEL,
        feil: resultat.detaljer ?? null,
      });
    }
    return { ...resultat, sjekketTid };
  } catch (err) {
    // Typisk: databasen selv er nede, så cache-lesing/skriving feiler også.
    // Ukjent er riktigere enn en falsk "oppe" her.
    return {
      oppe: false,
      ukjent: true,
      detaljer: err instanceof Error ? err.message : "Ukjent feil",
      sjekketTid: new Date(),
    };
  }
}
