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
  {
    navn: "Gunhild",
    epost: "gunhild@no.experis.com",
    allergier: ["Søtpotet og bønner ååårgh"],
  },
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
const client = createClient(
  url.startsWith("file:") ? { url } : { url, authToken },
);

async function main() {
  const manedensAnsattFinnes = await client.execute({
    sql: "select id from manedens_ansatt limit 1",
  });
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
    console.log(
      `Organisasjonen "${ORG_SLUG}" finnes allerede — hopper over seeding.`,
    );
    return;
  }

  const orgId = nanoid();
  await client.execute({
    sql: "insert into organisasjoner (id, slug, navn, admin_passord_hash) values (?, ?, ?, ?)",
    args: [orgId, ORG_SLUG, ORG_NAVN, await hashPassord(ORG_PASSORD)],
  });

  const personId = new Map();
  for (const { navn, epost, allergier } of TEAM) {
    const id = nanoid();
    personId.set(navn, id);
    await client.execute({
      sql: "insert into personer (id, organisasjon_id, navn, epost, allergier, verified) values (?, ?, ?, ?, ?, 1)",
      args: [id, orgId, navn, epost, JSON.stringify(allergier)],
    });
  }

  // Grupper med litt overlapp (Maxwell er med i to) — brukes til å demonstrere
  // gruppeavgrensning av hvem som er invitert til et arrangement.
  const GRUPPER = {
    "Senior Konsulenter": ["Torstein", "Espen", "Vegard", "Maxwell"],
    Academy: ["An", "Carl", "Simen", "Maxwell"],
    Administrasjon: ["Gunhild", "Steinar"],
  };
  const gruppeId = new Map();
  for (const navn of Object.keys(GRUPPER)) {
    const id = nanoid();
    gruppeId.set(navn, id);
    await client.execute({
      sql: "insert into grupper (id, organisasjon_id, navn) values (?, ?, ?)",
      args: [id, orgId, navn],
    });
  }
  for (const [gruppeNavn, medlemmer] of Object.entries(GRUPPER)) {
    for (const navn of medlemmer) {
      await client.execute({
        sql: "insert into person_grupper (id, person_id, gruppe_id) values (?, ?, ?)",
        args: [nanoid(), personId.get(navn), gruppeId.get(gruppeNavn)],
      });
    }
  }

  const arrangementId = nanoid();
  const kortkode = "demo1";
  const tidspunkt = 1790607600; // 28. september 2026 kl. 17:00 (Europe/Oslo)

  const infotekst = `Velkommen til årets skalldyrsfest!

Dørene åpnes kl. 18. Vi starter med aperitiff og noe godt i glasset.

Maten serveres kl. 19. Utover kvelden blir det musikkquiz og blokkfløytekonkurranse.`;

  await client.execute({
    sql: `insert into arrangementer
      (id, organisasjon_id, kortkode, tittel, tidspunkt, sted_navn, infotekst, allergener, spor_om_kjoring)
      values (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    args: [
      arrangementId,
      orgId,
      kortkode,
      "Skalldyrsfest 2026",
      tidspunkt,
      "Storingavika, Mathopen, Bergen",
      infotekst,
      JSON.stringify(["Skalldyr", "Peanøtter"]),
    ],
  });

  const arrangement2Id = nanoid();
  const kortkode2 = "demo2";
  const tidspunkt2 = 1788624000; // 5. september 2026 kl. 18:00 (Europe/Oslo)

  await client.execute({
    sql: `insert into arrangementer
      (id, organisasjon_id, kortkode, tittel, tidspunkt, sted_navn, infotekst, spor_om_kjoring)
      values (?, ?, ?, ?, ?, ?, ?, 1)`,
    args: [
      arrangement2Id,
      orgId,
      kortkode2,
      "Innedag og Minigolf",
      tidspunkt2,
      "Bergen",
      "Bli med på en aktiv kveld med brettspill, mingling innendørs og en runde minigolf!",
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
    args: [
      nanoid(),
      arrangement2Id,
      "Minigolf",
      1788631200,
      "Bergen Minigolfpark",
      "Taco",
    ],
  });

  // Demo2 avgrenses til Academy-gruppen — demonstrerer at kun inviterte ser
  // arrangementet i navnevalget på /i/demo2 og i arrangørsidens gjesteliste.
  // Demo1 (Skalldyrsfesten) forblir bevisst ugruppert = hele org er invitert.
  await client.execute({
    sql: "insert into arrangement_grupper (id, arrangement_id, gruppe_id) values (?, ?, ?)",
    args: [nanoid(), arrangement2Id, gruppeId.get("Academy")],
  });

  // Dummy RSVP-/bilkjøring-svar slik at arrangørsidens opptelling og
  // Bilkjøring-seksjon har noe å vise fram i en fersk demo.
  // Dekker bevisst alle svarStatus- (ja/kanskje/nei) og kjoringStatus-verdier
  // (kjorer_ikke/kjorer_uten_plass/kjorer_med_plass/trenger_skyss) minst én
  // gang, pluss variasjon i plasstall (4 og 5, sistnevnte for å vise "5+"-
  // pillen). Steinar er BEVISST utelatt fra denne lista — han er den eneste
  // som skal fremstå som "har ikke svart", og er også målet for
  // e2e/rsvp.spec.ts (som selv skriver et svar for ham ved kjøring).
  const svarDemo1 = [
    { navn: "Torstein", status: "ja", kjoring: "kjorer_med_plass", plasser: 4 },
    { navn: "Gunhild", status: "ja", kjoring: "trenger_skyss", plasser: null },
    { navn: "Espen", status: "kanskje", kjoring: "kjorer_ikke", plasser: null },
    { navn: "An", status: "ja", kjoring: "kjorer_uten_plass", plasser: null },
    { navn: "Carl", status: "nei", kjoring: null, plasser: null },
    { navn: "Vegard", status: "ja", kjoring: "kjorer_med_plass", plasser: 5 },
    {
      navn: "Simen",
      status: "kanskje",
      kjoring: "trenger_skyss",
      plasser: null,
    },
    {
      navn: "Maxwell",
      status: "kanskje",
      kjoring: "kjorer_uten_plass",
      plasser: null,
    },
  ];
  // Kun Academy-medlemmer svarer på demo2, siden arrangementet er gruppeavgrenset
  // til nettopp Academy (se arrangement_grupper-innsettingen over).
  const svarDemo2 = [
    { navn: "An", status: "ja", kjoring: "trenger_skyss", plasser: null },
    { navn: "Carl", status: "ja", kjoring: "kjorer_ikke", plasser: null },
    { navn: "Simen", status: "ja", kjoring: null, plasser: null },
    {
      navn: "Maxwell",
      status: "kanskje",
      kjoring: "kjorer_uten_plass",
      plasser: null,
    },
  ];
  for (const [arrId, svar] of [
    [arrangementId, svarDemo1],
    [arrangement2Id, svarDemo2],
  ]) {
    for (const { navn, status, kjoring, plasser } of svar) {
      await client.execute({
        sql: `insert into arrangement_svar (id, person_id, arrangement_id, status, kjoring, kjoring_plasser)
          values (?, ?, ?, ?, ?, ?)`,
        args: [nanoid(), personId.get(navn), arrId, status, kjoring, plasser],
      });
    }
  }

  // Fem tøyseanmeldelser fra teamet, seedet som ekte rader i anmeldelser slik
  // at forsidens marquee ikke er tom før noen faktisk sender inn en anmeldelse.
  const anmeldelser = [
    { tekst: "Det kan ikkje hete Koman — det gårkje an!", avsender: "Gunhild", stjerner: 2, anbefaler: true },
    { tekst: "Likte navnet veldig godt.", avsender: "An", stjerner: 5, anbefaler: true },
    { tekst: "Brukervennlig og stilig.", avsender: "Vegard", stjerner: 5, anbefaler: true },
    { tekst: "Fakturerer dere ikke??", avsender: "Espen", stjerner: 1, anbefaler: false },
    { tekst: "Dette er nybrotsarbeid.", avsender: "Torstein", stjerner: 5, anbefaler: true },
  ];
  for (const { tekst, avsender, stjerner, anbefaler } of anmeldelser) {
    await client.execute({
      sql: `insert into anmeldelser (id, stjerner, avsender, tekst, anbefaler) values (?, ?, ?, ?, ?)`,
      args: [nanoid(), stjerner, avsender, tekst, anbefaler ? 1 : 0],
    });
  }

  console.log(
    `Seedet organisasjon "${ORG_NAVN}" (/${ORG_SLUG}), passord: ${ORG_PASSORD}`,
  );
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
