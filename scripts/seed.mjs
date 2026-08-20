// Engangs-seed for lokal dev — kjør med `node scripts/seed.mjs`.
// Oppretter organisasjonen "Experis Bergen" med teamrosteret og ett
// demo-arrangement, slik at man slipper å gå gjennom hele opprett-flyten
// manuelt for å teste innlogging/dashbord/arrangørside.
import { createClient } from "@libsql/client";
import { randomBytes, scrypt } from "node:crypto";
import { promisify } from "node:util";
import { nanoid } from "nanoid";

const scryptAsync = promisify(scrypt);
const KEYLEN = 64;

async function hashPassord(passord) {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = await scryptAsync(passord, salt, KEYLEN);
  return `${salt}:${derivedKey.toString("hex")}`;
}

const ORG_SLUG = "experis-bergen";
const ORG_NAVN = "Experis Bergen";
const ORG_PASSORD = "bergen1234";

const TEAM = [
  { navn: "Torstein", epost: "torstein@no.experis.com", allergier: [] },
  { navn: "Gunhild", epost: "gunhild@no.experis.com", allergier: ["Søtpotet og bønner ååårgh"] },
  { navn: "Espen", epost: "espen@no.experis.com", allergier: [] },
  { navn: "An", epost: "an@no.experis.com", allergier: ["Melk"] },
  { navn: "Carl", epost: "carl@no.experis.com", allergier: [] },
  { navn: "Vegard", epost: "vegard@no.experis.com", allergier: ["Peanøtter"] },
  { navn: "Simen", epost: "simen@no.experis.com", allergier: [] },
  { navn: "Maxwell", epost: "maxwell@no.experis.com", allergier: ["Skalldyr"] },
  { navn: "Steinar", epost: "steinar@no.experis.com", allergier: [] },
];

const url = process.env.TURSO_DATABASE_URL ?? "file:local.db";
const authToken = process.env.TURSO_AUTH_TOKEN;
const client = createClient(url.startsWith("file:") ? { url } : { url, authToken });

async function main() {
  const manedensAnsattFinnes = await client.execute({ sql: "select id from manedens_ansatt limit 1" });
  if (manedensAnsattFinnes.rows.length === 0) {
    await client.execute({
      sql: "insert into manedens_ansatt (id, navn, begrunnelse) values (?, ?, ?)",
      args: [nanoid(), "Torstein", null],
    });
    console.log(`Seedet "Torstein" som månedens ansatt.`);
  }

  const finnes = await client.execute({
    sql: "select id from organisasjoner where slug = ?",
    args: [ORG_SLUG],
  });
  if (finnes.rows.length > 0) {
    console.log(`Organisasjonen "${ORG_SLUG}" finnes allerede — hopper over seeding.`);
    return;
  }

  const orgId = nanoid();
  await client.execute({
    sql: "insert into organisasjoner (id, slug, navn, admin_passord_hash) values (?, ?, ?, ?)",
    args: [orgId, ORG_SLUG, ORG_NAVN, await hashPassord(ORG_PASSORD)],
  });

  for (const { navn, epost, allergier } of TEAM) {
    await client.execute({
      sql: "insert into personer (id, organisasjon_id, navn, epost, allergier, verified) values (?, ?, ?, ?, ?, 1)",
      args: [nanoid(), orgId, navn, epost, JSON.stringify(allergier)],
    });
  }

  const arrangementId = nanoid();
  const kortkode = "demo1";
  const tidspunkt = 1790607600; // 28. september 2026 kl. 17:00 (Europe/Oslo)

  const infotekst = `Velkommen til årets skalldyrsfest!

Dørene åpnes kl. 18. Vi starter med aperitiff og noe godt i glasset.

Maten serveres kl. 19. Utover kvelden blir det musikkquiz og blokkfløytekonkurranse.`;

  await client.execute({
    sql: `insert into arrangementer
      (id, organisasjon_id, kortkode, tittel, tidspunkt, sted_navn, infotekst, allergener, admin_passord_hash)
      values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      arrangementId,
      orgId,
      kortkode,
      "Skalldyrsfest 2026",
      tidspunkt,
      "Storingavika, Mathopen, Bergen",
      infotekst,
      JSON.stringify(["Skalldyr", "Kan inneholde spor av peanøtter"]),
      await hashPassord(ORG_PASSORD),
    ],
  });

  const arrangement2Id = nanoid();
  const kortkode2 = "demo2";
  const tidspunkt2 = 1788624000; // 5. september 2026 kl. 18:00 (Europe/Oslo)

  await client.execute({
    sql: `insert into arrangementer
      (id, organisasjon_id, kortkode, tittel, tidspunkt, sted_navn, infotekst, admin_passord_hash)
      values (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      arrangement2Id,
      orgId,
      kortkode2,
      "Innedag og Minigolf",
      tidspunkt2,
      "Bergen",
      "Bli med på en aktiv kveld med brettspill, mingling innendørs og en runde minigolf!",
      await hashPassord(ORG_PASSORD),
    ],
  });

  await client.execute({
    sql: `insert into delarrangementer (id, arrangement_id, navn, tidspunkt, sted_navn, matservering, mat_type)
      values (?, ?, ?, ?, ?, 0, null)`,
    args: [nanoid(), arrangement2Id, "Innedag", tidspunkt2, null],
  });
  await client.execute({
    sql: `insert into delarrangementer (id, arrangement_id, navn, tidspunkt, sted_navn, matservering, mat_type)
      values (?, ?, ?, ?, ?, 1, ?)`,
    args: [nanoid(), arrangement2Id, "Minigolf", 1788631200, "Bergen Minigolfpark", "Taco"],
  });

  console.log(`Seedet organisasjon "${ORG_NAVN}" (/${ORG_SLUG}), passord: ${ORG_PASSORD}`);
  console.log(`${TEAM.length} personer i teamrosteret.`);
  console.log(`Demo-arrangement "Skalldyrsfest 2026" på /a/${kortkode}`);
  console.log(`Demo-arrangement "Innedag og Minigolf" på /a/${kortkode2}`);
}

main()
  .catch((err) => {
    console.error("Seeding feilet", err);
    process.exitCode = 1;
  })
  .finally(() => client.close());
