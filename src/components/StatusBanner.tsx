import { hentChatbotStatus, sjekkDatabaseLive } from "@/lib/helsesjekk";

export async function StatusBanner() {
  const [db, chatbot] = await Promise.all([sjekkDatabaseLive(), hentChatbotStatus()]);
  if (db.oppe && chatbot.oppe) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="print:hidden bg-[#6b0000]/10 px-4 py-2.5 text-center text-sm font-medium text-primary dark:bg-[#6b0000]/20"
    >
      Vi opplever for tiden litt problemer med tjenesten.
    </div>
  );
}
