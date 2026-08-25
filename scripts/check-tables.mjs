import { createClient } from "@libsql/client";

const url = process.env.TURSO_DATABASE_URL ?? "file:local.db";
const authToken = process.env.TURSO_AUTH_TOKEN;
const client = createClient(url.startsWith("file:") ? { url } : { url, authToken });

async function main() {
  const res = await client.execute({ sql: "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;" });
  console.log('Tables:', res.rows.map(r => r[0]).join(', '));
  await client.close();
}

main().catch(err => { console.error(err); process.exit(1); });
