import { sql } from "drizzle-orm";
import { sqliteTable, text, real, integer, uniqueIndex } from "drizzle-orm/sqlite-core";

export const svarStatus = ["ja", "nei", "kanskje"] as const;
export type SvarStatus = (typeof svarStatus)[number];

export const organisasjoner = sqliteTable("organisasjoner", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  navn: text("navn").notNull(),
  adminPassordHash: text("admin_passord_hash").notNull(),
  opprettet: integer("opprettet", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const arrangementer = sqliteTable("arrangementer", {
  id: text("id").primaryKey(),
  organisasjonId: text("organisasjon_id")
    .notNull()
    .references(() => organisasjoner.id, { onDelete: "cascade" }),
  kortkode: text("kortkode").notNull().unique(),
  tittel: text("tittel").notNull(),
  tidspunkt: integer("tidspunkt", { mode: "timestamp" }).notNull(),
  sluttTidspunkt: integer("slutt_tidspunkt", { mode: "timestamp" }),
  stedNavn: text("sted_navn").notNull(),
  stedLat: real("sted_lat"),
  stedLng: real("sted_lng"),
  infotekst: text("infotekst"),
  allergener: text("allergener", { mode: "json" }).$type<string[]>(),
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
  sluttTidspunkt: integer("slutt_tidspunkt", { mode: "timestamp" }),
  stedNavn: text("sted_navn"),
  stedLat: real("sted_lat"),
  stedLng: real("sted_lng"),
  matservering: integer("matservering", { mode: "boolean" }).notNull().default(false),
  matType: text("mat_type"),
});

export const personer = sqliteTable(
  "personer",
  {
    id: text("id").primaryKey(),
    organisasjonId: text("organisasjon_id")
      .notNull()
      .references(() => organisasjoner.id, { onDelete: "cascade" }),
    navn: text("navn").notNull(),
    epost: text("epost"),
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
  (table) => [uniqueIndex("personer_organisasjon_epost_idx").on(table.organisasjonId, table.epost)],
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
  },
  (table) => [uniqueIndex("svar_person_delarrangement_idx").on(table.personId, table.delarrangementId)],
);

// Anonyme aktivitetsforslag sendt inn av ansatte via /[orgSlug]/forslag (f.eks. via QR-kode
// i fellesarealer). `ip` brukes kun til rate-limiting, aldri vist i UI. `brukt` settes til
// true når arrangøren faktisk oppretter et arrangement basert på forslaget via chatboten.
export const aktivitetsforslag = sqliteTable("aktivitetsforslag", {
  id: text("id").primaryKey(),
  organisasjonId: text("organisasjon_id")
    .notNull()
    .references(() => organisasjoner.id, { onDelete: "cascade" }),
  tekst: text("tekst").notNull(),
  ip: text("ip"),
  brukt: integer("brukt", { mode: "boolean" }).notNull().default(false),
  opprettet: integer("opprettet", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// Overordnet "kommer du?"-svar for hele arrangementet, uavhengig av programposter.
// Adskilt fra `svar` (som er per programpost) siden et arrangement kan ha null
// programposter og likevel trenge et sted å lagre om gjesten kommer eller ikke.
export const arrangementSvar = sqliteTable(
  "arrangement_svar",
  {
    id: text("id").primaryKey(),
    personId: text("person_id")
      .notNull()
      .references(() => personer.id, { onDelete: "cascade" }),
    arrangementId: text("arrangement_id")
      .notNull()
      .references(() => arrangementer.id, { onDelete: "cascade" }),
    status: text("status", { enum: svarStatus }).notNull(),
  },
  (table) => [uniqueIndex("arrangement_svar_person_arrangement_idx").on(table.personId, table.arrangementId)],
);
