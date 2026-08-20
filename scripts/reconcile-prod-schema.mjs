// Engangsscript — kjøres midlertidig som del av `vercel-build` (se package.json),
// IKKE lokalt. TURSO_DATABASE_URL/TURSO_AUTH_TOKEN er "Sensitive"-type env vars
// i Vercel, som per Vercels eget design aldri kan leses ut igjen via
// `vercel env pull`/dashboard etter de er satt (ikke en Claude Code-begrensning,
// bekreftet 2026-08-20 ved at samme "[SENSITIVE]"-placeholder dukket opp i et
// helt ferskt, ikke-Claude-tilkoblet terminalvindu). Selve Vercel-buildet har
// derimot ekte tilgang til verdiene ved kjøretid — derfor kjøres reconcile-steget
// der i stedet for lokalt.
//
// Bakgrunn: prod-DB har schema-drift fra ad-hoc `db:push`-kjøringer FØR
// commit 96151d7 ("fix production outage from missing turso migrations")
// gikk over til committede migrasjoner. Resultatet er en blanding: NOEN av
// objektene i drizzle/0001_sync-schema-drift.sql finnes allerede i prod
// (derfor feiler `drizzle-kit migrate` med "already exists"), mens MINST
// `tjenestestatus` mest sannsynlig IKKE finnes ennå (derfor viser prod
// StatusBanner "problemer med tjenesten" akkurat nå — hentChatbotStatus sin
// spørring mot `tjenestestatus` kaster, og det tolkes som nede).
//
// Dette scriptet er idempotent og trygt å kjøre uansett nåværende state:
// 1. Leser drizzle/0001_sync-schema-drift.sql, går gjennom hvert CREATE
//    TABLE / CREATE UNIQUE INDEX / ALTER TABLE ADD COLUMN.
// 2. Sjekker faktisk prod-schema (sqlite_master / pragma table_info) FØR
//    hvert statement, og kjører KUN de som faktisk mangler.
// 3. Til slutt: markerer 0001-migrasjonen som anvendt i
//    __drizzle_migrations (samme created_at/folderMillis-sjekk som
//    drizzle-orm sin egen libsql-migrator bruker), slik at neste
//    `drizzle-kit migrate` (og dermed neste Vercel-deploy) hopper over den
//    i stedet for å prøve på nytt.
//
// Kjør:
//   vercel env pull --environment=production .env.prod
//   source .env.prod && TURSO_DATABASE_URL=$TURSO_DATABASE_URL TURSO_AUTH_TOKEN=$TURSO_AUTH_TOKEN node scripts/reconcile-prod-schema.mjs
//   rm .env.prod
//
// Slett denne filen etter kjøring, jf. global regel om å ikke la
// engangsverktøy ligge.

import { createClient } from "@libsql/client";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const TAG = "0001_sync-schema-drift";

if (!process.env.TURSO_DATABASE_URL || !process.env.TURSO_AUTH_TOKEN) {
  console.error("Mangler TURSO_DATABASE_URL / TURSO_AUTH_TOKEN i miljøet.");
  process.exit(1);
}

const journal = JSON.parse(readFileSync("drizzle/meta/_journal.json", "utf8"));
const entry = journal.entries.find((e) => e.tag === TAG);
if (!entry) {
  console.error(`Fant ikke journal-oppføring for ${TAG}`);
  process.exit(1);
}

const rawSql = readFileSync(`drizzle/${TAG}.sql`, "utf8");
const hash = createHash("sha256").update(rawSql).digest("hex");
const statements = rawSql
  .split("--> statement-breakpoint")
  .map((s) => s.trim())
  .filter(Boolean);

const client = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

async function tableExists(name) {
  const res = await client.execute({
    sql: "SELECT 1 FROM sqlite_master WHERE type='table' AND name=?",
    args: [name],
  });
  return res.rows.length > 0;
}

async function indexExists(name) {
  const res = await client.execute({
    sql: "SELECT 1 FROM sqlite_master WHERE type='index' AND name=?",
    args: [name],
  });
  return res.rows.length > 0;
}

async function columnExists(table, column) {
  const res = await client.execute(`PRAGMA table_info(\`${table}\`)`);
  return res.rows.some((r) => r.name === column);
}

for (const statement of statements) {
  let skip = false;
  let label = statement.split("\n")[0].slice(0, 70);

  const createTable = statement.match(/^CREATE TABLE `(\w+)`/i);
  const createIndex = statement.match(/^CREATE (?:UNIQUE )?INDEX `(\w+)`/i);
  const addColumn = statement.match(/^ALTER TABLE `(\w+)` ADD `(\w+)`/i);

  if (createTable) {
    skip = await tableExists(createTable[1]);
  } else if (createIndex) {
    skip = await indexExists(createIndex[1]);
  } else if (addColumn) {
    skip = await columnExists(addColumn[1], addColumn[2]);
  }

  if (skip) {
    console.log(`SKIP (finnes allerede): ${label}`);
    continue;
  }

  await client.execute(statement);
  console.log(`KJØRT: ${label}`);
}

await client.execute(`
  CREATE TABLE IF NOT EXISTS __drizzle_migrations (
    id SERIAL PRIMARY KEY,
    hash text NOT NULL,
    created_at numeric
  )
`);

const latest = await client.execute(
  "SELECT created_at FROM __drizzle_migrations ORDER BY created_at DESC LIMIT 1",
);
const latestCreatedAt = latest.rows[0] ? Number(latest.rows[0].created_at) : 0;

if (latestCreatedAt >= entry.when) {
  console.log(`${TAG} var allerede markert som anvendt i __drizzle_migrations.`);
} else {
  await client.execute({
    sql: "INSERT INTO __drizzle_migrations (hash, created_at) VALUES (?, ?)",
    args: [hash, entry.when],
  });
  console.log(`Markerte ${TAG} som anvendt (created_at=${entry.when}).`);
}

console.log("\nFerdig. Prod-schema er nå i sync med drizzle/0001_sync-schema-drift.sql.");
console.log("Neste steg: trigger et nytt Vercel-deploy (redeploy siste commit) — drizzle-kit migrate skal nå gå gjennom uten feil.");
