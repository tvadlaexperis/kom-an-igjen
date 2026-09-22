import type { personer } from "@/db/schema";

type Person = Pick<typeof personer.$inferSelect, "organisasjonId" | "epost">;

// Org-ekvivalenten til erTillattEpost() (internalAllowlist.ts) — re-sjekkes ved
// HVER navngitt innlogging (passkey og magic-link), ikke bare ved registrering.
// Avviser når personraden er borte, når personen er flyttet til en annen
// organisasjon enn den innloggingen skjer mot, eller når e-posten er blitt
// nullstilt i medlemsadmin (fjernet e-post = navngitt innlogging tilbakekalt,
// se validated-roaming-falcon.md Del 2 og Del 4).
export function harNavngittInnloggingsTilgang(person: Person | undefined, forventetOrgId: string): boolean {
  if (!person) return false;
  if (person.organisasjonId !== forventetOrgId) return false;
  if (!person.epost) return false;
  return true;
}
