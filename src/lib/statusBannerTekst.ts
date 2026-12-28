export type StatusBannerInput = { databaseOppe: boolean };

/** Returnerer teksten det globale statusbanneret skal vise, eller null når alt er i orden. */
export function statusBannerTekst({ databaseOppe }: StatusBannerInput): string | null {
  if (databaseOppe) return null;
  return "Vi har problemer med å hente data akkurat nå. Svar og innlogging kan feile — prøv igjen om litt.";
}
