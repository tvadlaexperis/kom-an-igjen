import { sql } from "drizzle-orm";
import { sqliteTable, text, real, integer, uniqueIndex } from "drizzle-orm/sqlite-core";

export const svarStatus = ["ja", "nei", "kanskje"] as const;
export type SvarStatus = (typeof svarStatus)[number];

export const arrangementer = sqliteTable("arrangementer", {
  id: text("id").primaryKey(),
  kortkode: text("kortkode").notNull().unique(),
  tittel: text("tittel").notNull(),
  tidspunkt: integer("tidspunkt", { mode: "timestamp" }).notNull(),
  stedNavn: text("sted_navn").notNull(),
  stedLat: real("sted_lat"),
  stedLng: real("sted_lng"),
  adminPassordHash: text("admin_passord_hash").notNull(),
  opprettet: integer("opprettet", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const delarrangementer = sqliteTable("delarrangementer", {
  id: text("id").primaryKey(),
  arrangementId: text("arrangement_id")
    .notNull()
    .references(() => arrangementer.id, { onDelete: "cascade" }),
  navn: text("navn").notNull(),
  tidspunkt: integer("tidspunkt", { mode: "timestamp" }).notNull(),
  stedNavn: text("sted_navn"),
  stedLat: real("sted_lat"),
  stedLng: real("sted_lng"),
  tilbyrMiddag: integer("tilbyr_middag", { mode: "boolean" }).notNull().default(false),
});

export const personer = sqliteTable(
  "personer",
  {
    id: text("id").primaryKey(),
    arrangementId: text("arrangement_id")
      .notNull()
      .references(() => arrangementer.id, { onDelete: "cascade" }),
    navn: text("navn").notNull(),
    epost: text("epost").notNull(),
    telefon: text("telefon"),
    allergier: text("allergier", { mode: "json" }).$type<string[]>().notNull().default([]),
    verified: integer("verified", { mode: "boolean" }).notNull().default(true),
    kommentar: text("kommentar"),
    opprettet: integer("opprettet", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    sistOppdatert: integer("sist_oppdatert", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [uniqueIndex("personer_arrangement_epost_idx").on(table.arrangementId, table.epost)],
);

export const svar = sqliteTable(
  "svar",
  {
    id: text("id").primaryKey(),
    personId: text("person_id")
      .notNull()
      .references(() => personer.id, { onDelete: "cascade" }),
    delarrangementId: text("delarrangement_id")
      .notNull()
      .references(() => delarrangementer.id, { onDelete: "cascade" }),
    status: text("status", { enum: svarStatus }).notNull(),
    vilHaMiddag: integer("vil_ha_middag", { mode: "boolean" }),
  },
  (table) => [uniqueIndex("svar_person_delarrangement_idx").on(table.personId, table.delarrangementId)],
);
