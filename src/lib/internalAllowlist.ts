// Tilgang til eVent Internal styres av en eksplisitt, kommaseparert liste
// INTERNAL_ALLOWLIST_EPOSTER. Ikke hardkodet i git siden e-post er PII og
// listen skal kunne endres uten ny deploy.
//
// Domenebasert tilgang (alle @no.experis.com automatisk) ble innført
// 2026-08-19, men REVERSERT 2026-08-20: Microsoft 365 sin mailsikkerhet
// karantener/dropper stille e-post fra det ferske vmglasskulen.com-
// avsenderdomenet til @no.experis.com-mottakere (ikke synlig i mottakers
// egen spam-mappe) — bekreftet ved at identisk e-post ble levert momentant
// til en privat @me.com-adresse samtidig. Domenebasert allowlisting er
// dermed verdiløs når magic-link-mailen uansett aldri når frem. Personer
// utenfor listen kan be om tilgang via et eget skjema
// (bePomInternTilgang i src/app/internal/actions.ts).
function listeFraEnv(): string[] {
  return (process.env.INTERNAL_ALLOWLIST_EPOSTER ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function erTillattEpost(epost: string): boolean {
  return listeFraEnv().includes(epost.trim().toLowerCase());
}
