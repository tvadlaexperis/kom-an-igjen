// Tilgang til Koman Internal styres av domenet no.experis.com (alle ansatte),
// pluss en valgfri kommaseparert unntaksliste INTERNAL_ALLOWLIST_EPOSTER for
// enkeltpersoner utenfor domenet. Ikke hardkodet i git siden e-post er PII og
// domenet/listen skal kunne endres uten ny deploy.
//
// 2026-08-20: reversert til kun eksplisitt liste fordi Microsoft 365 stille
// karantenerte magic-link-mail fra vmglasskulen.com til @no.experis.com.
// 2026-08-20 (senere): gjeninnført domenebasert tilgang på brukers ønske —
// IT-admin skal hviteliste avsenderdomenet, som løser root cause. Hvis
// karantene-problemet dukker opp igjen for domenebrukere, sjekk om
// hvitelistingen faktisk ble gjort før du reverserer på nytt.
const TILLATT_DOMENE = "no.experis.com";

function listeFraEnv(): string[] {
  return (process.env.INTERNAL_ALLOWLIST_EPOSTER ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function erTillattEpost(epost: string): boolean {
  const normalisert = epost.trim().toLowerCase();
  if (normalisert.endsWith(`@${TILLATT_DOMENE}`)) return true;
  return listeFraEnv().includes(normalisert);
}
