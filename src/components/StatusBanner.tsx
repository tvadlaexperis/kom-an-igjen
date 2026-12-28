import { sjekkDatabaseLive } from "@/lib/helsesjekk";
import { statusBannerTekst } from "@/lib/statusBannerTekst";

// Kun databasen styrer det globale banneret — den påvirker alle sider.
// Chatboten brukes bare på opprett-siden og viser sin egen feilmelding der,
// så et nedetidsbanner for den ville fått hele appen til å se nede ut.
export async function StatusBanner() {
  const db = await sjekkDatabaseLive();
  const tekst = statusBannerTekst({ databaseOppe: db.oppe });
  if (!tekst) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="print:hidden bg-primary/10 px-4 py-2.5 text-center text-sm font-medium text-primary"
    >
      {tekst}
    </div>
  );
}
