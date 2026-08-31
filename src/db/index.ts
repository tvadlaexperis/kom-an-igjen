import "server-only";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

if (!process.env.TURSO_DATABASE_URL && process.env.NODE_ENV === "production") {
  throw new Error(
    "TURSO_DATABASE_URL mangler i produksjon. Uten denne feiler databasen stille med en file:local.db-fallback, som gir kryptiske driver-feil (URL_SCHEME_NOT_SUPPORTED) i stedet for en tydelig oppstartsfeil.",
  );
}

const url = process.env.TURSO_DATABASE_URL || "file:local.db";
const authToken = process.env.TURSO_AUTH_TOKEN;

const client = createClient(
  url.startsWith("file:") ? { url } : { url, authToken },
);

export const db = drizzle(client, { schema });
